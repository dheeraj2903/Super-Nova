const request = require("supertest");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const app = require("../src/app");
const Product = require("../src/models/product.model");
const imagekitService = require("../src/services/imagekit.service");

jest.mock("../src/models/product.model");
jest.mock("../src/services/imagekit.service");
jest.mock("jsonwebtoken");

describe("Product specs and reviews", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = "test-secret";
  });

  describe("specs in createProduct and updateProduct", () => {
    test("POST /api/products parses JSON string specs and filters incomplete rows", async () => {
      jwt.verify.mockReturnValue({ id: "seller123", role: "seller" });
      imagekitService.uploadImage.mockResolvedValue({
        url: "https://imagekit.io/img.jpg",
        fileId: "1",
      });
      Product.create.mockImplementation(async (data) => ({
        _id: "prod1",
        ...data,
      }));

      const specsPayload = JSON.stringify([
        { label: "RAM", value: "16 GB" },
        { label: "  ", value: "Ignored" },
        { label: "Storage", value: "512 GB SSD" },
      ]);

      const res = await request(app)
        .post("/api/products")
        .set("Authorization", "Bearer token")
        .field("title", "Laptop Pro")
        .field("priceAmount", "75000")
        .field("specs", specsPayload);

      expect(res.statusCode).toBe(201);
      expect(Product.create).toHaveBeenCalledWith(
        expect.objectContaining({
          specs: [
            { label: "RAM", value: "16 GB" },
            { label: "Storage", value: "512 GB SSD" },
          ],
        })
      );
    });

    test("PATCH /api/products/:id updates specs and drops empty rows", async () => {
      jwt.verify.mockReturnValue({ id: "seller123", role: "seller" });
      const product = {
        seller: { toString: () => "seller123" },
        specs: [],
        save: jest.fn().mockResolvedValue(true),
      };
      Product.findOne.mockResolvedValue(product);

      const id = new mongoose.Types.ObjectId().toString();
      const res = await request(app)
        .patch(`/api/products/${id}`)
        .set("Authorization", "Bearer token")
        .send({
          specs: [
            { label: "Weight", value: "1.4 kg" },
            { label: "", value: "Empty" },
          ],
        });

      expect(res.statusCode).toBe(200);
      expect(product.specs).toEqual([{ label: "Weight", value: "1.4 kg" }]);
      expect(product.save).toHaveBeenCalled();
    });
  });

  describe("POST /api/products/:id/reviews", () => {
    test("creates a new review (201) and recalculates ratings", async () => {
      jwt.verify.mockReturnValue({
        id: "user1",
        role: "user",
        email: "user1@example.com",
      });

      const product = {
        _id: new mongoose.Types.ObjectId().toString(),
        reviews: [],
        ratings: { average: 0, count: 0 },
        save: jest.fn().mockResolvedValue(true),
      };
      Product.findById.mockResolvedValue(product);

      const res = await request(app)
        .post(`/api/products/${product._id}/reviews`)
        .set("Authorization", "Bearer token")
        .send({ rating: 5, comment: "Great quality!", city: "Pune" });

      expect(res.statusCode).toBe(201);
      expect(res.body.ratings).toEqual({ average: 5, count: 1 });
      expect(res.body.reviews).toHaveLength(1);
      expect(res.body.reviews[0]).toMatchObject({
        user: "user1",
        name: "user1@example.com",
        rating: 5,
        comment: "Great quality!",
        city: "Pune",
      });
      expect(product.save).toHaveBeenCalled();
    });

    test("updates existing review for same user (200) and recalculates average", async () => {
      jwt.verify.mockReturnValue({
        id: "user1",
        role: "user",
        name: "Aarav",
      });

      const product = {
        _id: new mongoose.Types.ObjectId().toString(),
        reviews: [
          {
            _id: "rev1",
            user: { toString: () => "user1" },
            name: "Aarav",
            rating: 3,
            comment: "Okay",
            city: "",
          },
          {
            _id: "rev2",
            user: { toString: () => "user2" },
            name: "Diya",
            rating: 5,
            comment: "Loved it",
            city: "Delhi",
          },
        ],
        ratings: { average: 4, count: 2 },
        save: jest.fn().mockResolvedValue(true),
      };
      Product.findById.mockResolvedValue(product);

      const res = await request(app)
        .post(`/api/products/${product._id}/reviews`)
        .set("Authorization", "Bearer token")
        .send({ rating: 4, comment: "Better after update", city: "Mumbai" });

      expect(res.statusCode).toBe(200);
      expect(res.body.ratings).toEqual({ average: 4.5, count: 2 });
      expect(product.reviews[0].rating).toBe(4);
      expect(product.reviews[0].comment).toBe("Better after update");
      expect(product.reviews[0].city).toBe("Mumbai");
    });

    test("returns 400 when rating or comment is invalid", async () => {
      jwt.verify.mockReturnValue({ id: "user1", role: "user" });
      const id = new mongoose.Types.ObjectId().toString();

      const res = await request(app)
        .post(`/api/products/${id}/reviews`)
        .set("Authorization", "Bearer token")
        .send({ rating: 6, comment: "" });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe("Validation failed");
    });
  });

  describe("DELETE /api/products/:id/reviews/:reviewId", () => {
    test("allows owner to delete review and resets ratings when empty", async () => {
      jwt.verify.mockReturnValue({ id: "user1", role: "user" });

      const product = {
        _id: new mongoose.Types.ObjectId().toString(),
        reviews: [
          {
            _id: "rev1",
            user: { toString: () => "user1" },
            rating: 5,
            comment: "Nice",
          },
        ],
        ratings: { average: 5, count: 1 },
        save: jest.fn().mockResolvedValue(true),
      };
      Product.findById.mockResolvedValue(product);

      const res = await request(app)
        .delete(`/api/products/${product._id}/reviews/rev1`)
        .set("Authorization", "Bearer token");

      expect(res.statusCode).toBe(200);
      expect(res.body.reviews).toEqual([]);
      expect(res.body.ratings).toEqual({ average: 0, count: 0 });
      expect(product.save).toHaveBeenCalled();
    });

    test("allows admin to delete another user's review", async () => {
      jwt.verify.mockReturnValue({ id: "admin1", role: "admin" });

      const product = {
        _id: new mongoose.Types.ObjectId().toString(),
        reviews: [
          {
            _id: "rev1",
            user: { toString: () => "user1" },
            rating: 2,
            comment: "Spam",
          },
          {
            _id: "rev2",
            user: { toString: () => "user2" },
            rating: 4,
            comment: "Good",
          },
        ],
        ratings: { average: 3, count: 2 },
        save: jest.fn().mockResolvedValue(true),
      };
      Product.findById.mockResolvedValue(product);

      const res = await request(app)
        .delete(`/api/products/${product._id}/reviews/rev1`)
        .set("Authorization", "Bearer token");

      expect(res.statusCode).toBe(200);
      expect(res.body.reviews).toHaveLength(1);
      expect(res.body.ratings).toEqual({ average: 4, count: 1 });
    });

    test("returns 403 when non-owner non-admin tries to delete review", async () => {
      jwt.verify.mockReturnValue({ id: "otherUser", role: "user" });

      const product = {
        _id: new mongoose.Types.ObjectId().toString(),
        reviews: [
          {
            _id: "rev1",
            user: { toString: () => "user1" },
            rating: 5,
            comment: "Nice",
          },
        ],
        ratings: { average: 5, count: 1 },
        save: jest.fn(),
      };
      Product.findById.mockResolvedValue(product);

      const res = await request(app)
        .delete(`/api/products/${product._id}/reviews/rev1`)
        .set("Authorization", "Bearer token");

      expect(res.statusCode).toBe(403);
      expect(product.save).not.toHaveBeenCalled();
    });
  });
});
