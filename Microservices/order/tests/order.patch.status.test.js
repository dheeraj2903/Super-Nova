const request = require("supertest");
const jwt = require("jsonwebtoken");

const app = require("../src/app");
const orderModel = require("../src/models/order.model");

jest.mock("jsonwebtoken");
jest.mock("../src/models/order.model");

describe("PATCH /api/orders/:id/status", () => {

    const validOrderId = "507f1f77bcf86cd799439011";

    beforeEach(() => {
        jest.clearAllMocks();

        jwt.verify.mockReturnValue({
            id: "seller123",
            username: "seller",
            email: "seller@test.com",
            role: "seller"
        });
    });

    test("should update order status for seller", async () => {
        const order = {
            _id: validOrderId,
            status: "PENDING",
            save: jest.fn().mockResolvedValue(true)
        };

        orderModel.findById.mockResolvedValue(order);

        const res = await request(app)
            .patch(`/api/orders/${validOrderId}/status`)
            .set("Authorization", "Bearer token")
            .send({ status: "SHIPPED" });

        expect(res.statusCode).toBe(200);
        expect(order.status).toBe("SHIPPED");
        expect(order.save).toHaveBeenCalled();
        expect(res.body.order.status).toBe("SHIPPED");
    });

    test("should return 400 for invalid status", async () => {
        const res = await request(app)
            .patch(`/api/orders/${validOrderId}/status`)
            .set("Authorization", "Bearer token")
            .send({ status: "UNKNOWN" });

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe("Invalid order status");
        expect(orderModel.findById).not.toHaveBeenCalled();
    });

    test("should return 400 for invalid ObjectId", async () => {
        const res = await request(app)
            .patch("/api/orders/invalid-id/status")
            .set("Authorization", "Bearer token")
            .send({ status: "CONFIRMED" });

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe("Invalid order ID");
        expect(orderModel.findById).not.toHaveBeenCalled();
    });

    test("should return 403 when role is user", async () => {
        jwt.verify.mockReturnValue({
            id: "user123",
            role: "user"
        });

        const res = await request(app)
            .patch(`/api/orders/${validOrderId}/status`)
            .set("Authorization", "Bearer token")
            .send({ status: "CONFIRMED" });

        expect(res.statusCode).toBe(403);
    });

    test("should return 404 when order does not exist", async () => {
        orderModel.findById.mockResolvedValue(null);

        const res = await request(app)
            .patch(`/api/orders/${validOrderId}/status`)
            .set("Authorization", "Bearer token")
            .send({ status: "DELIVERED" });

        expect(res.statusCode).toBe(404);
        expect(res.body.message).toBe("Order not found");
    });

});
