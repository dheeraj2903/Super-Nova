const orderModel = require('../models/order.model');
const productModel = require('../models/product.model');

async function getMetrics(req, res) {
    try {
        // Extract seller ObjectId from decoded JWT payload
        const sellerId = req.user.id || req.user._id;

        // Get all products for this seller
        const products = await productModel.find({ seller: sellerId });
        const productIds = products.map(p => p._id);

        // Get all orders containing seller's products
        const orders = await orderModel.find({
            'items.product': { $in: productIds },
            status: { $in: [ "CONFIRMED", "SHIPPED", "DELIVERED" ] }
        });

        // Sales: total number of items sold
        let sales = 0;
        let revenue = 0;
        const productSales = {};

        orders.forEach(order => {
            order.items.forEach(item => {
                // Compare ObjectIds using .equals() rather than reference equality
                if (productIds.some(id => id.equals(item.product))) {
                    sales += item.quantity;
                    revenue += item.price.amount * item.quantity;
                    productSales[item.product] = (productSales[item.product] || 0) + item.quantity;
                }
            });
        });

        // Top products by quantity sold
        const topProducts = Object.entries(productSales)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([productId, qty]) => {
                const prod = products.find(p => p._id.equals(productId));
                return prod ? { id: prod._id, title: prod.title, sold: qty } : null;
            })
            .filter(Boolean);

        return res.json({
            sales,
            revenue,
            topProducts
        });
    } catch (error) {
        console.error('Error fetching metrics:', error);
        return res.status(500).json({
            message: 'Internal Server Error'
        });
    }
}

async function getOrders(req, res) {
    try {
        const sellerId = req.user.id || req.user._id;

        // Get all products for this seller
        const products = await productModel.find({ seller: sellerId });
        const productIds = products.map(p => p._id);

        // Get all orders containing seller's products
        // Fixed: populate actual user schema fields (fullName, username, email)
        const orders = await orderModel.find({
            'items.product': { $in: productIds }
        }).populate('user', 'fullName username email').sort({ createdAt: -1 });

        // Filter order items to only include those from this seller
        const filteredOrders = orders.map(order => {
            const filteredItems = order.items.filter(item => productIds.some(id => id.equals(item.product)));
            return {
                ...order.toObject(),
                items: filteredItems
            };
        }).filter(order => order.items.length > 0);

        return res.json(filteredOrders);
    } catch (error) {
        console.error("Error fetching orders:", error);
        return res.status(500).json({
            message: 'Internal Server Error'
        });
    }
}

async function getProducts(req, res) {
    try {
        const sellerId = req.user.id || req.user._id;

        const products = await productModel.find({ seller: sellerId });

        return res.json(products);
    } catch (error) {
        console.error('Error fetching products:', error);
        return res.status(500).json({
            message: 'Internal Server Error'
        });
    }
}

module.exports = {
    getMetrics,
    getOrders,
    getProducts
}