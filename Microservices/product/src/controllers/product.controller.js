const { default: mongoose } = require("mongoose");
const productModel = require("../models/product.model");
const { uploadImage } = require("../services/imagekit.service");
const { publishToQueue } = require('../broker/broker');
const { getCache, setCache, deleteCacheByPattern } = require('../services/redis.service');

function parseSpecs(rawSpecs) {
  if (rawSpecs === undefined || rawSpecs === null || rawSpecs === "") {
    return [];
  }

  let parsed = rawSpecs;
  if (typeof rawSpecs === "string") {
    try {
      parsed = JSON.parse(rawSpecs);
    } catch {
      return [];
    }
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed
    .filter((item) => item && typeof item === "object")
    .map((item) => ({
      label: typeof item.label === "string" ? item.label.trim() : String(item.label ?? "").trim(),
      value: typeof item.value === "string" ? item.value.trim() : String(item.value ?? "").trim(),
    }))
    .filter((item) => item.label.length > 0 && item.value.length > 0);
}

function recalculateRatings(reviews) {
  const count = reviews.length;
  if (count === 0) {
    return { average: 0, count: 0 };
  }
  const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
  const average = Math.round((sum / count) * 10) / 10;
  return { average, count };
}


async function createProduct(req, res) {
  try {
    const {
      title,
      description,
      priceAmount,
      priceCurrency = "INR",
      category,
      brand,
      discountPrice,
      tags,
      stock,
      specs,
    } = req.body;

    if (!title || !priceAmount) {
      return res
        .status(400)
        .json({ message: "title, priceAmount and seller are required" });
    }

    const seller = req.user.id; // Extract seller fron authenticated user

    const price = {
      amount: Number(priceAmount),
      currency: priceCurrency,
    };

    const images = await Promise.all(
      (req.files || []).map((file) => uploadImage({ buffer: file.buffer })),
    );

    const productData = {
      title,
      description,
      price,
      seller,
      images,
    };

    if (category !== undefined) productData.category = category;
    if (brand !== undefined) productData.brand = brand;
    if (discountPrice !== undefined && discountPrice !== "") {
      productData.discountPrice = Number(discountPrice);
    }
    if (tags !== undefined) {
      productData.tags = Array.isArray(tags)
        ? tags
        : String(tags).split(",").map((t) => t.trim()).filter(Boolean);
    }
    if (stock !== undefined && stock !== "") {
      productData.stock = Number(stock);
    }
    productData.specs = parseSpecs(specs);

    const product = await productModel.create(productData);

    await publishToQueue('PRODUCT_SELLER_DASHBOARD.PRODUCT_CREATED', product);
    await publishToQueue('PRODUCT_NOTIFICATION.PRODUCT_CREATED', {
      email: req.user.email,
      productId: product._id,
      sellerId: seller
    });

    await deleteCacheByPattern('products:list:*');

    return res.status(201).json({
      message: "Product created",
      data: product,
    });
  } catch (err) {
    console.error("Create product error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

async function getProducts(req, res) {
  try {
    const cacheKey = `products:list:${JSON.stringify(req.query)}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const {
      q,
      category,
      minPrice,
      maxPrice,
      minprice,
      maxprice,
      seller,
      sort,
      page,
      skip = 0,
      limit = 20,
    } = req.query;

    const filter = {};

    if (q) {
      const escapedQ = String(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escapedQ, "i");
      filter.$or = [
        { title: regex },
        { description: regex },
        { brand: regex },
        { tags: regex },
      ];
    }

    if (category) {
      filter.category = String(category).trim().toLowerCase();
    }

    const effectiveMinPrice = minPrice ?? minprice;
    const effectiveMaxPrice = maxPrice ?? maxprice;

    if (effectiveMinPrice !== undefined && effectiveMinPrice !== "") {
      filter["price.amount"] = {
        ...filter["price.amount"],
        $gte: Number(effectiveMinPrice),
      };
    }

    if (effectiveMaxPrice !== undefined && effectiveMaxPrice !== "") {
      filter["price.amount"] = {
        ...filter["price.amount"],
        $lte: Number(effectiveMaxPrice),
      };
    }

    if (seller) {
      filter.seller = seller;
    }

    const parsedLimit = Math.min(Number(limit) || 20, 20);
    const parsedPage = page
      ? Math.max(Number(page) || 1, 1)
      : Math.floor((Number(skip) || 0) / parsedLimit) + 1;
    const parsedSkip = page
      ? (parsedPage - 1) * parsedLimit
      : Number(skip) || 0;

    let query = productModel
      .find(filter)
      .skip(parsedSkip)
      .limit(parsedLimit);

    if (sort === "newest") {
      query = query.sort({ createdAt: -1 });
    } else if (sort === "price_asc") {
      query = query.sort({ "price.amount": 1 });
    } else if (sort === "price_desc") {
      query = query.sort({ "price.amount": -1 });
    } else if (sort === "top_rated" || sort === "rating_desc") {
      query = query.sort({ "ratings.average": -1 });
    }

    const [products, total, categoryAgg] = await Promise.all([
      query,
      productModel.countDocuments(filter),
      productModel.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
    ]);

    const safeTotal = typeof total === "number" ? total : products.length;
    const totalPages = Math.max(1, Math.ceil(safeTotal / parsedLimit));
    const categoryCounts = {};
    if (Array.isArray(categoryAgg)) {
      categoryAgg.forEach((item) => {
        if (item && item._id) {
          categoryCounts[item._id] = item.count;
        }
      });
    }

    const responseBody = {
      data: products,
      pagination: {
        total: safeTotal,
        page: parsedPage,
        limit: parsedLimit,
        totalPages,
      },
      categoryCounts,
    };

    await setCache(cacheKey, responseBody, 120);

    return res.status(200).json(responseBody);
  } catch (err) {
    console.error("GET PRODUCTS ERROR:", err.message);
    return res.status(500).json({
      message: "Internal server error",
      error: err.message
    });
  }
}

async function getProductById(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    const cacheKey = `products:item:${id}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const product = await productModel.findById(id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const responseBody = { product: product };
    await setCache(cacheKey, responseBody, 300);

    return res.status(200).json(responseBody);
  } catch (err) {
   
    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

async function updateProduct(req, res) {

    try {
        const { id } = req.params;
    
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid product id"
            });
        }
    
        // const product = await productModel.findOne({
        //     _id: id,
        //     seller: req.user.id
        // });
    
        const product = await productModel.findOne({
            _id: id,
        });
    
        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }
    
        if (product.seller.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Forbidden: You can only update your own product'})
        }
    
        const allowedUpdates = [
            "title",
            "description",
            "price",
            "category",
            "brand",
            "discountPrice",
            "tags",
            "stock",
            "specs",
        ];
    
        for (const key of Object.keys(req.body)) {
    
            if (!allowedUpdates.includes(key)) {
                continue;
            }
    
            if (key === "price" && typeof req.body.price === "object" && req.body.price !== null) {
    
                if (req.body.price.amount !== undefined) {
                    product.price.amount = Number(req.body.price.amount);
                }
    
                if (req.body.price.currency !== undefined) {
                    product.price.currency = req.body.price.currency;
                }
    
            } else if (key === "discountPrice" || key === "stock") {
                if (req.body[key] !== undefined && req.body[key] !== "") {
                    product[key] = Number(req.body[key]);
                }
            } else if (key === "specs") {
                product.specs = parseSpecs(req.body.specs);
            } else {
    
                product[key] = req.body[key];
    
            }
        }
    
        await product.save();

        await deleteCacheByPattern('products:list:*');
        await deleteCacheByPattern(`products:item:${id}`);
    
        return res.status(200).json({
            message: "Product updated",
            product
        });
    } catch (err) {
        console.error("Update Product ERROR:", err);

        return res.status(500).json({
            message: "Interval server error"
        });
    }
}

async function deleteProduct (req, res) {

    try {
        const { id } = req.params;
    
        if(!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid product id'})
        }
    
        const product = await productModel.findOne({
            _id:id
        })
    
        if (!product) {
            return res.status(404).json({ message: 'Product not found'});
        }
    
        if (product.seller.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Forbidden: You can only delte your own products'})
        }
    
        await productModel.findOneAndDelete({ _id: id });
        await deleteCacheByPattern('products:list:*');
        await deleteCacheByPattern(`products:item:${id}`);
        return res.status(200).json({ message: 'Product deleted'});
    } catch (err) {
        console.error(err)
        return res.status(500).json({
            message: "Internal server error"
        })
    }
}

async function getProductBySeller (req, res) {

    try {
        const seller = req.user;
    
        const { skip = 0, limit = 20 } = req.query
    
        const products = await productModel.find({ seller: seller.id }).skip(skip).limit(Math.min(limit, 20));
    
        return res.status(200).json({ data: products})
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Internal server error"})
    }
}

async function addProductReview(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    const product = await productModel.findById(id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const { rating, comment, name, city } = req.body;

    const reviewerName =
      (typeof name === "string" && name.trim()) ||
      (req.user?.fullName?.firstName &&
        `${req.user.fullName.firstName}${req.user.fullName.lastName ? ` ${req.user.fullName.lastName}` : ""}`) ||
      (typeof req.user?.name === "string" && req.user.name.trim()) ||
      (typeof req.user?.username === "string" && req.user.username.trim()) ||
      (typeof req.user?.email === "string" && req.user.email.trim()) ||
      "Customer";

    if (!Array.isArray(product.reviews)) {
      product.reviews = [];
    }

    const existingIndex = product.reviews.findIndex(
      (r) => r.user && r.user.toString() === String(req.user.id)
    );

    let isUpdate = false;
    if (existingIndex !== -1) {
      isUpdate = true;
      product.reviews[existingIndex].rating = Number(rating);
      product.reviews[existingIndex].comment = String(comment).trim();
      product.reviews[existingIndex].name = reviewerName;
      if (city !== undefined) {
        product.reviews[existingIndex].city = String(city).trim();
      }
    } else {
      product.reviews.push({
        user: req.user.id,
        name: reviewerName,
        rating: Number(rating),
        comment: String(comment).trim(),
        city: city !== undefined ? String(city).trim() : "",
        verifiedPurchase: false,
        createdAt: new Date(),
      });
    }

    product.ratings = recalculateRatings(product.reviews);
    await product.save();

    await deleteCacheByPattern('products:list:*');
    await deleteCacheByPattern(`products:item:${id}`);

    return res.status(isUpdate ? 200 : 201).json({
      reviews: product.reviews,
      ratings: product.ratings,
    });
  } catch (err) {
    console.error("Add product review error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

async function deleteProductReview(req, res) {
  try {
    const { id, reviewId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    const product = await productModel.findById(id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const reviews = Array.isArray(product.reviews) ? product.reviews : [];
    const targetReview = reviews.find((r) => String(r._id) === String(reviewId));

    if (!targetReview) {
      return res.status(404).json({ message: "Review not found" });
    }

    const isOwner = targetReview.user && targetReview.user.toString() === String(req.user.id);
    const isAdmin = req.user?.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Forbidden: You can only delete your own review" });
    }

    product.reviews = reviews.filter((r) => String(r._id) !== String(reviewId));
    product.ratings = recalculateRatings(product.reviews);
    await product.save();

    await deleteCacheByPattern('products:list:*');
    await deleteCacheByPattern(`products:item:${id}`);

    return res.status(200).json({
      reviews: product.reviews,
      ratings: product.ratings,
    });
  } catch (err) {
    console.error("Delete product review error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getProductBySeller,
  addProductReview,
  deleteProductReview
}
