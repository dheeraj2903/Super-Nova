const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser")
const productRoute = require("../src/routes/product.routes")


const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get('/', (req, res) => {
    res.status(200).json({
        message: 'Product service is running'
    })
})

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'product' });
});

app.use("/api/products", productRoute);


module.exports= app;