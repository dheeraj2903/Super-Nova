const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const app = require('../src/app');
const productModel = require('../src/models/product.model');
const orderModel = require('../src/models/order.model');

jest.mock('jsonwebtoken');
jest.mock('../src/models/product.model');
jest.mock('../src/models/order.model');

describe('Seller Dashboard Service', () => {
    const sellerId = new mongoose.Types.ObjectId().toString();
    const prodId1 = new mongoose.Types.ObjectId();
    const prodId2 = new mongoose.Types.ObjectId();
    const otherProdId = new mongoose.Types.ObjectId();

    beforeEach(() => {
        jest.clearAllMocks();
        process.env.JWT_SECRET = 'test-secret';
    });

    describe('GET /health', () => {
        test('returns 200 ok', async () => {
            const res = await request(app).get('/health');

            expect(res.statusCode).toBe(200);
            expect(res.body).toEqual({ status: 'ok' });
        });
    });

    describe('Auth & Role Middleware', () => {
        test('returns 401 when no token is provided', async () => {
            const res = await request(app).get('/api/seller/dashboard/metrics');

            expect(res.statusCode).toBe(401);
        });

        test('returns 403 when user role is not seller', async () => {
            jwt.verify.mockReturnValue({ id: sellerId, role: 'user' });

            const res = await request(app)
                .get('/api/seller/dashboard/metrics')
                .set('Authorization', 'Bearer valid-user-token');

            expect(res.statusCode).toBe(403);
        });
    });

    describe('GET /api/seller/dashboard/metrics', () => {
        test('returns aggregated sales, revenue, and topProducts for seller', async () => {
            jwt.verify.mockReturnValue({ id: sellerId, role: 'seller' });

            productModel.find.mockResolvedValue([
                { _id: prodId1, title: 'Wireless Headphones', seller: sellerId },
                { _id: prodId2, title: 'Desk Lamp', seller: sellerId }
            ]);

            orderModel.find.mockResolvedValue([
                {
                    status: 'CONFIRMED',
                    items: [
                        { product: prodId1, quantity: 2, price: { amount: 1500, currency: 'INR' } },
                        { product: otherProdId, quantity: 5, price: { amount: 999, currency: 'INR' } }
                    ]
                },
                {
                    status: 'DELIVERED',
                    items: [
                        { product: prodId2, quantity: 1, price: { amount: 800, currency: 'INR' } }
                    ]
                }
            ]);

            const res = await request(app)
                .get('/api/seller/dashboard/metrics')
                .set('Authorization', 'Bearer seller-token');

            expect(res.statusCode).toBe(200);
            expect(productModel.find).toHaveBeenCalledWith({ seller: sellerId });
            expect(res.body).toEqual({
                sales: 3,
                revenue: 3800,
                topProducts: [
                    { id: prodId1.toString(), title: 'Wireless Headphones', sold: 2 },
                    { id: prodId2.toString(), title: 'Desk Lamp', sold: 1 }
                ]
            });
        });
    });

    describe('GET /api/seller/dashboard/orders', () => {
        test('returns orders filtered to seller items', async () => {
            jwt.verify.mockReturnValue({ id: sellerId, role: 'seller' });

            productModel.find.mockResolvedValue([
                { _id: prodId1, title: 'Wireless Headphones', seller: sellerId }
            ]);

            const mockOrder = {
                _id: 'order-1',
                user: { username: 'buyer1', email: 'buyer@example.com' },
                status: 'CONFIRMED',
                items: [
                    { product: prodId1, quantity: 1, price: { amount: 1500, currency: 'INR' } },
                    { product: otherProdId, quantity: 2, price: { amount: 500, currency: 'INR' } }
                ],
                toObject() {
                    return {
                        _id: this._id,
                        user: this.user,
                        status: this.status,
                        items: this.items
                    };
                }
            };

            const sort = jest.fn().mockResolvedValue([mockOrder]);
            const populate = jest.fn().mockReturnValue({ sort });
            orderModel.find.mockReturnValue({ populate });

            const res = await request(app)
                .get('/api/seller/dashboard/orders')
                .set('Authorization', 'Bearer seller-token');

            expect(res.statusCode).toBe(200);
            expect(populate).toHaveBeenCalledWith('user', 'fullName username email');
            expect(res.body).toHaveLength(1);
            expect(res.body[0].items).toHaveLength(1);
            expect(res.body[0].items[0].product).toBe(prodId1.toString());
        });
    });

    describe('GET /api/seller/dashboard/products', () => {
        test('returns all products for authenticated seller', async () => {
            jwt.verify.mockReturnValue({ id: sellerId, role: 'seller' });

            const products = [
                { _id: prodId1.toString(), title: 'Wireless Headphones', seller: sellerId }
            ];
            productModel.find.mockResolvedValue(products);

            const res = await request(app)
                .get('/api/seller/dashboard/products')
                .set('Authorization', 'Bearer seller-token');

            expect(res.statusCode).toBe(200);
            expect(productModel.find).toHaveBeenCalledWith({ seller: sellerId });
            expect(res.body).toEqual(products);
        });
    });
});
