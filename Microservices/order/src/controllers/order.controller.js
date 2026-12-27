const mongoose = require('mongoose');
const orderModel = require('../models/order.model');
const axios = require('axios');
const { publishToQueue } = require('../broker/broker');

const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://localhost:3001';
const CART_SERVICE_URL = process.env.CART_SERVICE_URL || 'http://localhost:3002';
const ALLOWED_ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

async function createOrder(req, res) {

    const user = req.user;
    const token = req.cookies?.token || req.headers?.authorization?.split(' ')[ 1 ];

    try {
        
        // Fetch user cart from cart service
        const cartResponse = await axios.get(`${CART_SERVICE_URL}/api/cart`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const cart = cartResponse.data?.cart;
        if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
            return res.status(400).json({ message: 'Cart is empty' });
        }

        const products = await Promise.all(cart.items.map(async (item) => {
            return (await axios.get(`${PRODUCT_SERVICE_URL}/api/products/${item.productId}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })).data.product
        }))

        let priceAmount = 0;
        const orderItems = [];

        for (const item of cart.items) {
            const product = products.find(p => p && p._id.toString() === item.productId.toString());

            if (!product) {
                return res.status(400).json({ message: `Product ${item.productId} not found` });
            }

            //if not in stock, does not allow order creation
            if (product.stock < item.quantity) {
                return res.status(400).json({
                    message: `Product ${product.title} is out of stock or insufficient stock`
                });
            }

            const itemTotal = product.price.amount * item.quantity;
            priceAmount += itemTotal;

            orderItems.push({
                product: item.productId,
                quantity: item.quantity,
                price: {
                    amount: itemTotal,
                    currency: product.price.currency
                }
            });
        }

        const order = await orderModel.create({
            user: user.id,
            items: orderItems,
            status: "PENDING",
            totalPrice: {
                amount: priceAmount,
                currency: "INR" // assuming all product are in USD for simplicity
            },
            shippingAddress: {
                street: req.body.shippingAddress.street,
                city: req.body.shippingAddress.city,
                state: req.body.shippingAddress.state,
                zip: req.body.shippingAddress.pincode || req.body.shippingAddress.zip,
                country: req.body.shippingAddress.country,
            }
        })

        try {
            await axios.delete(`${CART_SERVICE_URL}/api/cart`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
        } catch (cartClearErr) {
            console.error("Error clearing cart:", cartClearErr.message);
        }

        try {
            await publishToQueue('ORDER_SELLER_DASHBOARD.ORDER_CREATED', order);
        } catch (queueErr) {
            console.error("Error publishing order to queue:", queueErr.message);
        }

        res.status(201).json({ order });

    } catch (err) {
        console.error("Error fetching cart:", err.message)
        return res.status(500).json({ message: "Internal server error", error: err.message});
    }
}

async function getMyOrders(req, res) {
    const user = req.user;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    try {
        const orders = await orderModel
            .find({ user: user.id})
            .skip(skip)
            .limit(limit)
            .sort({ createdAt: -1 })

        const totalOrders = await orderModel.countDocuments({
            user: user.id
        });

        res.status(200).json({
            orders,
            meta: {
                total: totalOrders,
                page,
                limit
            }
        })
    } catch (err) {
        res.status(500).json({ message: 'Interval server error'})
    }
}

async function getOrderById(req, res) {

    const user = req.user;
    const orderId = req.params.id;

    try {
        const order = await orderModel.findById(orderId);

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (user.role !== 'admin' && order.user.toString() !== user.id){
            return res.status(403).json({ message: 'Forbidden: You do not have access to this order'})
        }

        res.status(200).json({ order });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid order ID' });
        }
        res.status(500).json({ message: 'Internal server error', error: err.message})
    }
}

async function cancelOrderById(req, res) {

    const user = req.user;
    const orderId = req.params.id;

    try {
        const order = await orderModel.findById(orderId)

        if (!order) {
            return res.status(404).json({ message: "Order not found"})
        }

        if (order.user.toString() !== user.id) {
            return res.status(403).json({ message: 'Forbidden: You do not have access to this order'})   
        }

        //only PENDING orders can be cancelled
        if (order.status !== "PENDING") {
            return res.status(409).json({ message: 'Order cannot be cancelled at this point'})
        }
        order.status = 'CANCELLED';
        await order.save();

        res.status(200).json({ order });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid order ID' });
        }
        res.status(500).json({ message: 'Interval server error', error: err.message})
    }
}

async function updateOrderAddress(req, res){
    const user = req.user;
    const orderId = req.params.id;

    try {
        const order = await orderModel.findById(orderId);

        if(!order) {
            return res.status(404).json({ message: 'Order not found' })
        }

        if(order.user.toString() !== user.id){
            return res.status(403).json({ message: "Forbidden: You do not have access to this order"})
        }

        // only PENDING orders can have address updated
        if(order.status !== 'PENDING') {
            return res.status(409).json({ message: 'Order address cannot be updated at this point'})
        }

        order.shippingAddress = {
            street: req.body.shippingAddress.street,
            city: req.body.shippingAddress.city,
            state: req.body.shippingAddress.state,
            zip: req.body.shippingAddress.pincode || req.body.shippingAddress.zip,
            country: req.body.shippingAddress.country,
        }

        await order.save()

        res.status(200).json({ order });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid order ID' });
        }
        res.status(500).json({ message: 'Internal server error', error: err.message})
    }
}

async function updateOrderStatus(req, res) {
    const orderId = req.params.id;
    const { status } = req.body;

    if (!status || !ALLOWED_ORDER_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Invalid order status' });
    }

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        return res.status(400).json({ message: 'Invalid order ID' });
    }

    try {
        const order = await orderModel.findById(orderId);

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (req.user.role === 'seller') {
            const items = Array.isArray(order.items) ? order.items : [];
            const hasSellerField = items.some((item) => item.seller !== undefined && item.seller !== null);
            let ownsItem = items.some(
                (item) => item.seller && item.seller.toString() === String(req.user.id)
            );

            if (!ownsItem && !hasSellerField && items.length > 0) {
                const token = req.cookies?.token || req.headers?.authorization?.split(' ')[1];
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const products = await Promise.all(
                    items.map(async (item) => {
                        try {
                            const response = await axios.get(`${PRODUCT_SERVICE_URL}/api/products/${item.product}`, { headers });
                            return response.data?.product;
                        } catch {
                            return null;
                        }
                    })
                );
                ownsItem = products.some(
                    (product) => product && product.seller && product.seller.toString() === String(req.user.id)
                );
            }

            if (!ownsItem) {
                return res.status(403).json({ message: 'Forbidden: You do not own any item in this order' });
            }
        }

        order.status = status;
        await order.save();

        res.status(200).json({ order });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid order ID' });
        }
        res.status(500).json({ message: 'Internal server error', error: err.message });
    }
}

module.exports = {
    createOrder,
    getMyOrders,
    getOrderById,
    cancelOrderById,
    updateOrderAddress,
    updateOrderStatus
}