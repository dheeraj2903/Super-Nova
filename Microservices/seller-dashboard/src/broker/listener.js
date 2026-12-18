const { subscribeToQueue } = require('../broker/broker');
const userModel = require('../models/user.model');
const productModel = require('../models/product.model'); // Fixed: was importing payment.model
const orderModel = require('../models/order.model');
const paymentModel = require('../models/payment.model');

// Safely persist replicated documents and ignore duplicate key errors on re-delivery
async function safeCreate(model, data, label) {
    try {
        await model.create(data);
    } catch (error) {
        if (error.code === 11000) {
            console.warn(`Duplicate ${label} ignored:`, data?._id || '');
            return;
        }
        console.error(`Failed to create ${label}:`, error.message || error);
    }
}

module.exports = async function () {
    await subscribeToQueue("AUTH_SELLER_DASHBOARD.USER_CREATED", async (user) => {
        await safeCreate(userModel, user, 'user');
    });

    // Fixed: queue name was PRODUCT_SELLER_DASHBOARD.USER_CREATED
    await subscribeToQueue("PRODUCT_SELLER_DASHBOARD.PRODUCT_CREATED", async (product) => {
        await safeCreate(productModel, product, 'product');
    });

    await subscribeToQueue('ORDER_SELLER_DASHBOARD.ORDER_CREATED', async (order) => {
        await safeCreate(orderModel, order, 'order');
    });

    // Fixed: save to paymentModel instead of orderModel
    await subscribeToQueue('PAYMENT_SELLER_DASHBOARD.PAYMENT_CREATED', async (payment) => {
        await safeCreate(paymentModel, payment, 'payment');
    });

    // Fixed: update paymentModel by razorpayOrderId with actual payment fields
    await subscribeToQueue('PAYMENT_SELLER_DASHBOARD.PAYMENT_UPDATE', async (payment) => {
        try {
            await paymentModel.findOneAndUpdate(
                { razorpayOrderId: payment.razorpayOrderId },
                {
                    paymentId: payment.paymentId,
                    signature: payment.signature,
                    status: payment.status
                },
                { new: true }
            );
        } catch (error) {
            console.error('Failed to update payment:', error.message || error);
        }
    });
};