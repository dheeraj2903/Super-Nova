const express = require("express");
const cors = require('cors');
const cartRouter = require('./routes/cart.routes')
const cookieParser = require('cookie-parser')

const app = express();

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use('/api/cart', cartRouter)

app.get('/', (req, res) => {
    res.status(200).json({
        message: 'Cart service is running'
    })
})

module.exports = app;