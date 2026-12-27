const userModel = require('../models/user.model');
const jwt = require("jsonwebtoken");
const redis = require("../db/redis");

async function authMiddleware(req, res, next) {
    const token = req.cookies.token;

    if(!token) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    try {
        const isBlacklisted = await redis.get(`blacklist:${token}`);
        if (isBlacklisted) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = decoded;

        req.user = user;   //Attach user info to request
        
        next();
        
    } catch (err) {
        return res.status(401).json({ message: "Unauthorized"})
    }
}

module.exports = {
    authMiddleware
}