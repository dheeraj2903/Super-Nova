const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const sellerRoutes = require('./routes/seller.routes');

const app = express();

// Allow credentialed requests from the configured frontend origin
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get('/', (req, res) => {
    res.status(200).json({ message: 'Seller Dashboard Service is running.' });
});

// Added: health check endpoint for service monitoring
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

app.use("/api/seller/dashboard", sellerRoutes);

module.exports = app;