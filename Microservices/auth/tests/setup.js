require('dotenv').config();

const mongoose = require("mongoose");
const userModel = require("../src/models/user.model");

jest.mock("../src/broker/broker", () => ({
    connect: jest.fn().mockResolvedValue(undefined),
    publishToQueue: jest.fn().mockResolvedValue(undefined),
    subscribeToQueue: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("../src/db/redis", () => ({
    set: jest.fn().mockResolvedValue("OK"),
    get: jest.fn().mockResolvedValue(null),
    del: jest.fn().mockResolvedValue(1),
}));

const users = [];

function matchesCondition(user, condition) {
    if (!condition || Object.keys(condition).length === 0) return true;

    for (const [key, value] of Object.entries(condition)) {
        if (key === "$or" && Array.isArray(value)) {
            if (!value.some((sub) => matchesCondition(user, sub))) return false;
            continue;
        }
        if (key === "addresses._id") {
            const targetId = value?.toString();
            if (!user.addresses.some((addr) => addr._id.toString() === targetId)) {
                return false;
            }
            continue;
        }
        if (value && typeof value === "object" && Array.isArray(value.$in)) {
            if (!value.$in.includes(user[key])) return false;
            continue;
        }
        if (key === "_id") {
            if (user._id.toString() !== value?.toString()) return false;
            continue;
        }
        if (user[key] !== value) {
            return false;
        }
    }
    return true;
}

function makeChainable(result) {
    const promise = Promise.resolve(result);
    promise.select = jest.fn(() => Promise.resolve(result));
    return promise;
}

beforeAll(() => {
    jest.spyOn(userModel, "create").mockImplementation(async (data) => {
        const doc = {
            _id: new mongoose.Types.ObjectId(),
            ...data,
            role: data.role || "user",
            addresses: (data.addresses || []).map((addr) => ({
                _id: new mongoose.Types.ObjectId(),
                ...addr,
            })),
            wishlist: data.wishlist || [],
            save: jest.fn(async function () {
                return this;
            }),
        };
        users.push(doc);
        return doc;
    });

    jest.spyOn(userModel, "findOne").mockImplementation((query = {}) => {
        const found = users.find((u) => matchesCondition(u, query)) || null;
        return makeChainable(found);
    });

    jest.spyOn(userModel, "findById").mockImplementation((id) => {
        const found = users.find((u) => u._id.toString() === id?.toString()) || null;
        return makeChainable(found);
    });

    jest.spyOn(userModel, "findOneAndUpdate").mockImplementation(async (query, update) => {
        const user = users.find((u) => matchesCondition(u, query));
        if (!user) return null;

        if (update?.$push?.addresses) {
            user.addresses.push({
                _id: new mongoose.Types.ObjectId(),
                ...update.$push.addresses,
            });
        }
        if (update?.$pull?.addresses?._id) {
            const targetId = update.$pull.addresses._id.toString();
            user.addresses = user.addresses.filter(
                (addr) => addr._id.toString() !== targetId
            );
        }
        return user;
    });

    jest.spyOn(userModel, "deleteMany").mockImplementation(async (query = {}) => {
        let deletedCount = 0;
        for (let i = users.length - 1; i >= 0; i--) {
            if (matchesCondition(users[i], query)) {
                users.splice(i, 1);
                deletedCount++;
            }
        }
        return { deletedCount };
    });
});

afterAll(() => {
    users.length = 0;
    jest.restoreAllMocks();
});
