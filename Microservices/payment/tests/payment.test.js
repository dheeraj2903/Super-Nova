process.env.JWT_SECRET = "test-jwt-secret";
process.env.RAZORPAY_KEY_ID = "rzp_test_key";
process.env.RAZORPAY_KEY_SECRET = "rzp_test_secret";
process.env.ORDER_SERVICE_URL = "http://orders-service:3003";

const mockCreateRazorpayOrder = jest.fn();

jest.mock("axios");
jest.mock("razorpay", () => {
  return jest.fn().mockImplementation(() => ({
    orders: {
      create: mockCreateRazorpayOrder,
    },
  }));
});
jest.mock("razorpay/dist/utils/razorpay-utils", () => ({
  validatePaymentVerification: jest.fn(),
}));
jest.mock("../src/broker/broker.js", () => ({
  publishToQueue: jest.fn(),
}));
jest.mock("../src/models/payment.model", () => ({
  findOne: jest.fn(),
  create: jest.fn(),
}));

const request = require("supertest");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const axios = require("axios");
const {
  validatePaymentVerification,
} = require("razorpay/dist/utils/razorpay-utils");
const { publishToQueue } = require("../src/broker/broker.js");
const paymentModel = require("../src/models/payment.model");
const app = require("../src/app");

describe("Payment Routes", () => {
  const userId = new mongoose.Types.ObjectId().toString();
  const otherUserId = new mongoose.Types.ObjectId().toString();
  const orderId = new mongoose.Types.ObjectId().toString();
  let token;

  beforeAll(() => {
    token = jwt.sign(
      {
        id: userId,
        role: "user",
        email: "user@example.com",
        username: "testuser",
        fullName: "Test User",
      },
      process.env.JWT_SECRET,
    );
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("POST /api/payments/create/:orderId", () => {
    it("returns 401 when no auth token is provided", async () => {
      const res = await request(app).post(`/api/payments/create/${orderId}`);
      expect(res.status).toBe(401);
    });

    it("returns 400 when orderId is not a valid ObjectId", async () => {
      const res = await request(app)
        .post("/api/payments/create/invalid-id")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Invalid orderId" });
    });

    it("returns 400 when a COMPLETED payment already exists for the order", async () => {
      paymentModel.findOne.mockResolvedValue({
        _id: "pay_1",
        order: orderId,
        status: "COMPLETED",
      });

      const res = await request(app)
        .post(`/api/payments/create/${orderId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "Payment already completed for this order",
      });
      expect(axios.get).not.toHaveBeenCalled();
    });

    it("returns 400 when order totalPrice is missing or invalid", async () => {
      paymentModel.findOne.mockResolvedValue(null);
      axios.get.mockResolvedValue({ data: { order: {} } });

      const res = await request(app)
        .post(`/api/payments/create/${orderId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Invalid order price" });
      expect(axios.get).toHaveBeenCalledWith(
        `http://orders-service:3003/api/orders/${orderId}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
    });

    it("creates payment and publishes broker events on success", async () => {
      paymentModel.findOne.mockResolvedValue(null);
      axios.get.mockResolvedValue({
        data: {
          order: {
            totalPrice: { amount: 50000, currency: "INR" },
          },
        },
      });
      mockCreateRazorpayOrder.mockResolvedValue({
        id: "order_rzp_123",
        amount: 50000,
        currency: "INR",
      });
      const createdPayment = {
        _id: "pay_123",
        order: orderId,
        razorpayOrderId: "order_rzp_123",
        user: userId,
        price: { amount: 50000, currency: "INR" },
        status: "PENDING",
      };
      paymentModel.create.mockResolvedValue(createdPayment);
      publishToQueue.mockResolvedValue();

      const res = await request(app)
        .post(`/api/payments/create/${orderId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        message: "Payment initiated",
        payment: createdPayment,
      });
      expect(publishToQueue).toHaveBeenCalledTimes(2);
    });

    it("still returns 201 if broker publish fails", async () => {
      paymentModel.findOne.mockResolvedValue(null);
      axios.get.mockResolvedValue({
        data: {
          order: {
            totalPrice: { amount: 50000, currency: "INR" },
          },
        },
      });
      mockCreateRazorpayOrder.mockResolvedValue({
        id: "order_rzp_123",
        amount: 50000,
        currency: "INR",
      });
      const createdPayment = {
        _id: "pay_123",
        order: orderId,
        razorpayOrderId: "order_rzp_123",
        user: userId,
        price: { amount: 50000, currency: "INR" },
      };
      paymentModel.create.mockResolvedValue(createdPayment);
      publishToQueue.mockRejectedValue(new Error("RabbitMQ down"));

      const res = await request(app)
        .post(`/api/payments/create/${orderId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(201);
      expect(res.body.message).toBe("Payment initiated");
    });
  });

  describe("POST /api/payments/verify", () => {
    it("returns 400 when required fields are missing or empty", async () => {
      const res = await request(app)
        .post("/api/payments/verify")
        .set("Authorization", `Bearer ${token}`)
        .send({ razorpayOrderId: "order_rzp_123", paymentId: "" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "razorpayOrderId, paymentId, and signature are required",
      });
    });

    it("returns 400 when signature is invalid", async () => {
      validatePaymentVerification.mockReturnValue(false);

      const res = await request(app)
        .post("/api/payments/verify")
        .set("Authorization", `Bearer ${token}`)
        .send({
          razorpayOrderId: "order_rzp_123",
          paymentId: "pay_rzp_123",
          signature: "bad_sig",
        });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Invalid signature" });
    });

    it("returns 404 when pending payment is not found", async () => {
      validatePaymentVerification.mockReturnValue(true);
      paymentModel.findOne.mockResolvedValue(null);

      const res = await request(app)
        .post("/api/payments/verify")
        .set("Authorization", `Bearer ${token}`)
        .send({
          razorpayOrderId: "order_rzp_123",
          paymentId: "pay_rzp_123",
          signature: "valid_sig",
        });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: "Payment not found" });
    });

    it("returns 403 when payment belongs to another user", async () => {
      validatePaymentVerification.mockReturnValue(true);
      paymentModel.findOne.mockResolvedValue({
        order: orderId,
        razorpayOrderId: "order_rzp_123",
        user: otherUserId,
        status: "PENDING",
      });

      const res = await request(app)
        .post("/api/payments/verify")
        .set("Authorization", `Bearer ${token}`)
        .send({
          razorpayOrderId: "order_rzp_123",
          paymentId: "pay_rzp_123",
          signature: "valid_sig",
        });

      expect(res.status).toBe(403);
      expect(res.body).toEqual({
        message: "Forbidden: You do not own this payment",
      });
    });

    it("verifies payment and publishes completion events on success", async () => {
      validatePaymentVerification.mockReturnValue(true);
      const mockPayment = {
        _id: "pay_123",
        order: orderId,
        razorpayOrderId: "order_rzp_123",
        user: userId,
        price: { amount: 50000, currency: "INR" },
        status: "PENDING",
        save: jest.fn().mockResolvedValue(true),
      };
      paymentModel.findOne.mockResolvedValue(mockPayment);
      publishToQueue.mockResolvedValue();

      const res = await request(app)
        .post("/api/payments/verify")
        .set("Authorization", `Bearer ${token}`)
        .send({
          razorpayOrderId: "order_rzp_123",
          paymentId: "pay_rzp_123",
          signature: "valid_sig",
        });

      expect(res.status).toBe(200);
      expect(mockPayment.status).toBe("COMPLETED");
      expect(mockPayment.paymentId).toBe("pay_rzp_123");
      expect(mockPayment.signature).toBe("valid_sig");
      expect(mockPayment.save).toHaveBeenCalled();
      expect(res.body.message).toBe("Payment verified successfully");
      expect(publishToQueue).toHaveBeenCalledTimes(2);
    });

    it("returns 500 and publishes PAYMENT_FAILED with orderId when save throws", async () => {
      validatePaymentVerification.mockReturnValue(true);
      const mockPayment = {
        _id: "pay_123",
        order: orderId,
        razorpayOrderId: "order_rzp_123",
        user: userId,
        price: { amount: 50000, currency: "INR" },
        status: "PENDING",
        save: jest.fn().mockRejectedValue(new Error("DB error")),
      };
      paymentModel.findOne.mockResolvedValue(mockPayment);
      publishToQueue.mockRejectedValue(new Error("Broker down"));

      const res = await request(app)
        .post("/api/payments/verify")
        .set("Authorization", `Bearer ${token}`)
        .send({
          razorpayOrderId: "order_rzp_123",
          paymentId: "pay_rzp_123",
          signature: "valid_sig",
        });

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ message: "Internal Server Error" });
      expect(publishToQueue).toHaveBeenCalledWith(
        "PAYMENT_NOTIFICATION.PAYMENT_FAILED",
        {
          email: "user@example.com",
          paymentId: "pay_rzp_123",
          orderId: "order_rzp_123",
          fullName: "Test User",
        },
      );
    });
  });
});
