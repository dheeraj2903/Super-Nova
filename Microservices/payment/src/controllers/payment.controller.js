const mongoose = require("mongoose");
const paymentModel = require("../models/payment.model");
const axios = require("axios");
const { publishToQueue } = require("../broker/broker.js");

require("dotenv").config();
const Razorpay = require("razorpay");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

async function safePublish(queueName, data) {
  try {
    await publishToQueue(queueName, data);
  } catch (err) {
    console.log("Broker publish failed:", err);
  }
}

async function createPayment(req, res) {
  const token = req.cookies?.token || req.headers?.authorization?.split(" ")[1];

  try {
    const orderId = req.params.orderId;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: "Invalid orderId" });
    }

    const existingPayment = await paymentModel.findOne({
      order: orderId,
      status: "COMPLETED",
    });
    if (existingPayment) {
      return res.status(400).json({ message: "Payment already completed for this order" });
    }

    const orderResponse = await axios.get(
      `${process.env.ORDER_SERVICE_URL || "http://localhost:3003"}/api/orders/` + orderId,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    const price = orderResponse.data?.order?.totalPrice;
    if (!price || typeof price.amount !== "number" || price.amount <= 0 || !price.currency) {
      return res.status(400).json({ message: "Invalid order price" });
    }

    const order = await razorpay.orders.create(price);

    const payment = await paymentModel.create({
      order: orderId,
      razorpayOrderId: order.id,
      user: req.user.id,
      price: {
        amount: order.amount,
        currency: order.currency,
      },
    });

    await safePublish("PAYMENT_SELLER_DASHBOARD.PAYMENT_CREATED", payment);

    await safePublish("PAYMENT_NOTIFICATION.PAYMENT_INITIATED", {
      email: req.user.email,
      orderId: orderId,
      amount: price.amount / 100,
      currency: price.currency,
      username: req.user.username
    })

    return res.status(201).json({ message: "Payment initiated", payment });

  } catch (err) {
    console.log(err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}

async function verifyPayment(req, res) {
  const { razorpayOrderId, paymentId, signature } = req.body;
  const secret = process.env.RAZORPAY_KEY_SECRET;

  if (
    typeof razorpayOrderId !== "string" || !razorpayOrderId.trim() ||
    typeof paymentId !== "string" || !paymentId.trim() ||
    typeof signature !== "string" || !signature.trim()
  ) {
    return res.status(400).json({ message: "razorpayOrderId, paymentId, and signature are required" });
  }

  try {
    const {
      validatePaymentVerification,
    } = require("razorpay/dist/utils/razorpay-utils");

    const isValid = validatePaymentVerification({
        order_id: razorpayOrderId,
        payment_id: paymentId,
    }, signature, secret)

    if (!isValid) {
        return res.status(400).json({ message: 'Invalid signature' });
    }

    const payment = await paymentModel.findOne({ razorpayOrderId, status: 'PENDING' });

    if (!payment) {
        return res.status(404).json({ message: 'Payment not found' })
    }

    if (String(payment.user) !== String(req.user.id)) {
        return res.status(403).json({ message: 'Forbidden: You do not own this payment' });
    }

    payment.paymentId = paymentId;
    payment.signature = signature;
    payment.status = 'COMPLETED';

    await payment.save();

    await safePublish("PAYMENT_NOTIFICATION.PAYMENT_COMPLETED",
      {
        email: req.user.email,
        orderId: payment.order,
        paymentId: payment.paymentId,
        amount: payment.price.amount / 100,
        currency: payment.price.currency,
        fullName: req.user.fullName
      }
    )

    await safePublish("PAYMENT_SELLER_DASHBOARD.PAYMENT_UPDATE", payment)

    return res.status(200).json({ message: 'Payment verified successfully', payment });

  } catch (err) {
      console.log(err);

      await safePublish("PAYMENT_NOTIFICATION.PAYMENT_FAILED",
      {
        email: req.user?.email,
        paymentId: paymentId,
        orderId: razorpayOrderId,
        fullName: req.user?.fullName
      }
    )
      return res.status(500).json({ message: 'Internal Server Error' })
  }
}

module.exports = {
  createPayment,
  verifyPayment,
};
