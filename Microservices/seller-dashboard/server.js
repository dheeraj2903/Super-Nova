require('dotenv').config();
const app = require('./src/app');

const connectDB = require('./src/db/db');
const listener = require('./src/broker/listener'); 
const { connect } = require("./src/broker/broker");

connectDB();

connect()
    .then(() => {
        listener();
    })
    .catch((err) => {
        console.error("Failed to initialize RabbitMQ listener:", err);
    });

const PORT = process.env.PORT || 3007;

app.listen(PORT, () => {
    console.log(`Seller server is running on port ${PORT}`);
});