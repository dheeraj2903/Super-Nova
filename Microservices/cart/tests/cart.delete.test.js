const request = require("supertest");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const app = require("../src/app");
const Cart = require("../src/models/cart.model");

jest.mock("../src/models/cart.model");
jest.mock("jsonwebtoken");

describe("DELETE /api/cart/items/:productId", () => {

    beforeEach(() => {
        jest.clearAllMocks();

        jwt.verify.mockReturnValue({
            id: "user123",
            role: "user"
        });
    });

    test("should remove item from cart", async () => {

        const productId = new mongoose.Types.ObjectId().toString();
        const otherId = new mongoose.Types.ObjectId().toString();

        const cart = {
            items: [
                { productId: { toString: () => productId }, quantity: 2 },
                { productId: { toString: () => otherId }, quantity: 1 }
            ],
            save: jest.fn().mockResolvedValue(true)
        };

        Cart.findOne.mockResolvedValue(cart);

        const res = await request(app)
            .delete(`/api/cart/items/${productId}`)
            .set("Authorization", "Bearer token");

        expect(res.statusCode).toBe(200);
        expect(res.body.message).toBe("Item removed from cart");
        expect(cart.items.length).toBe(1);
        expect(cart.save).toHaveBeenCalled();

    });

    test("should return 404 when cart not found", async () => {

        Cart.findOne.mockResolvedValue(null);

        const productId = new mongoose.Types.ObjectId().toString();

        const res = await request(app)
            .delete(`/api/cart/items/${productId}`)
            .set("Authorization", "Bearer token");

        expect(res.statusCode).toBe(404);
        expect(res.body.message).toBe("Cart not found");

    });

    test("should return 404 when item not found in cart", async () => {

        Cart.findOne.mockResolvedValue({
            items: []
        });

        const productId = new mongoose.Types.ObjectId().toString();

        const res = await request(app)
            .delete(`/api/cart/items/${productId}`)
            .set("Authorization", "Bearer token");

        expect(res.statusCode).toBe(404);
        expect(res.body.message).toBe("Product not found in cart");

    });

    test("should return 400 for invalid product id", async () => {

        const res = await request(app)
            .delete("/api/cart/items/abc")
            .set("Authorization", "Bearer token");

        expect(res.statusCode).toBe(400);

    });

    test("should return 401 when token missing", async () => {

        const productId = new mongoose.Types.ObjectId().toString();

        const res = await request(app)
            .delete(`/api/cart/items/${productId}`);

        expect(res.statusCode).toBe(401);

    });

    test("should return 403 when role is invalid", async () => {

        jwt.verify.mockReturnValue({
            id: "seller123",
            role: "seller"
        });

        const productId = new mongoose.Types.ObjectId().toString();

        const res = await request(app)
            .delete(`/api/cart/items/${productId}`)
            .set("Authorization", "Bearer token");

        expect(res.statusCode).toBe(403);

    });

});

describe("DELETE /api/cart", () => {

    beforeEach(() => {
        jest.clearAllMocks();

        jwt.verify.mockReturnValue({
            id: "user123",
            role: "user"
        });
    });

    test("should clear all items from cart", async () => {

        const cart = {
            items: [
                { productId: new mongoose.Types.ObjectId(), quantity: 2 }
            ],
            save: jest.fn().mockResolvedValue(true)
        };

        Cart.findOne.mockResolvedValue(cart);

        const res = await request(app)
            .delete("/api/cart")
            .set("Authorization", "Bearer token");

        expect(res.statusCode).toBe(200);
        expect(res.body.message).toBe("Cart cleared");
        expect(cart.items).toEqual([]);
        expect(cart.save).toHaveBeenCalled();

    });

    test("should return 404 when cart not found", async () => {

        Cart.findOne.mockResolvedValue(null);

        const res = await request(app)
            .delete("/api/cart")
            .set("Authorization", "Bearer token");

        expect(res.statusCode).toBe(404);
        expect(res.body.message).toBe("Cart not found");

    });

    test("should return 401 when token missing", async () => {

        const res = await request(app)
            .delete("/api/cart");

        expect(res.statusCode).toBe(401);

    });

    test("should return 403 when role is invalid", async () => {

        jwt.verify.mockReturnValue({
            id: "seller123",
            role: "seller"
        });

        const res = await request(app)
            .delete("/api/cart")
            .set("Authorization", "Bearer token");

        expect(res.statusCode).toBe(403);

    });

});
