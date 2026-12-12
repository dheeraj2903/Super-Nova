const { Redis } = require("ioredis");

let redis;

if (process.env.NODE_ENV === "test") {
    class FakeRedis {
        constructor() {
            this.store = new Map();
            this.expires = new Map();
        }

        async set(key, value, ...args) {
            this.store.set(key, value);
            if (args && args.length >= 2 && String(args[0]).toUpperCase() === "EX") {
                this.expires.set(key, Date.now() + Number(args[1]) * 1000);
            } else {
                this.expires.delete(key);
            }
            return "OK";
        }

        async get(key) {
            if (this.expires.has(key) && Date.now() > this.expires.get(key)) {
                this.store.delete(key);
                this.expires.delete(key);
                return null;
            }
            return this.store.get(key) || null;
        }

        async del(...keys) {
            let count = 0;
            for (const key of keys) {
                if (this.store.delete(key)) count++;
                this.expires.delete(key);
            }
            return count;
        }

        async keys(pattern) {
            const prefix = pattern.replace("*", "");
            return Array.from(this.store.keys()).filter((k) => k.startsWith(prefix));
        }
    }

    redis = new FakeRedis();
} else {
    redis = new Redis({
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT,
        password: process.env.REDIS_PASSWORD,
    });

    redis.on("connect", () => {
        console.log("Connected to Redis");
    });

    redis.on("error", (err) => {
        console.error("Redis error:", err.message);
    });
}

async function getCache(key) {
    if (process.env.NODE_ENV === "test") {
        return null;
    }
    try {
        const data = await redis.get(key);
        return data ? JSON.parse(data) : null;
    } catch (err) {
        return null;
    }
}

async function setCache(key, value, ttlSeconds = 120) {
    try {
        await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
    } catch (err) {
        // Ignore cache write errors if Redis is down
    }
}

async function deleteCacheByPattern(pattern) {
    try {
        const keys = await redis.keys(pattern);
        if (keys.length > 0) {
            await redis.del(...keys);
        }
    } catch (err) {
        // Ignore cache invalidation errors if Redis is down
    }
}

module.exports = {
    redis,
    getCache,
    setCache,
    deleteCacheByPattern,
};