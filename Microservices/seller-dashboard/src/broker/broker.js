const amqplib = require('amqplib');

let channel, connection;
let isReconnecting = false;
const subscriptions = [];

async function connect() {
    if (connection && channel) return connection;

    try {
        connection = await amqplib.connect(process.env.RABBIT_URL);
        console.log('Connected to RabbitMQ');

        connection.on('error', (err) => {
            console.error('RabbitMQ connection error:', err.message || err);
            connection = null;
            channel = null;
        });

        connection.on('close', () => {
            console.error('RabbitMQ connection closed. Reconnecting...');
            connection = null;
            channel = null;
            if (!isReconnecting) {
                isReconnecting = true;
                setTimeout(async () => {
                    isReconnecting = false;
                    await connect();
                    if (channel) {
                        for (const sub of subscriptions) {
                            await subscribeToQueue(sub.queueName, sub.callback);
                        }
                    }
                }, 5000);
            }
        });

        channel = await connection.createChannel();
        channel.on('error', (err) => {
            console.error('RabbitMQ channel error:', err.message || err);
            channel = null;
        });
        return connection;
    } catch (error) {
        console.error('Error connecting to RabbitMQ:', error.message || error);
        connection = null;
        channel = null;
        return null;
    }
}

async function subscribeToQueue(queueName, callback) {
    if (!subscriptions.some((sub) => sub.queueName === queueName && sub.callback === callback)) {
        subscriptions.push({ queueName, callback });
    }

    if (!channel || !connection) await connect();

    // Guard against unavailable RabbitMQ channel so startup does not crash
    if (!channel) {
        console.warn(`RabbitMQ channel unavailable; skipping subscription to ${queueName}`);
        return;
    }

    await channel.assertQueue(queueName, {
        durable: true
    });

    channel.consume(queueName, async (msg) => {
        if (msg !== null) {
            // Fixed: catch JSON/callback errors and nack failed messages
            try {
                const data = JSON.parse(msg.content.toString());
                await callback(data);
                channel.ack(msg);
            } catch (error) {
                console.error(`Error processing message from ${queueName}:`, error.message || error);
                channel.nack(msg, false, false);
            }
        }
    });
}

module.exports = {
    connect,
    subscribeToQueue
};