const amqplib = require('amqplib');

let channel, connection;

async function connect() {
    if (connection && channel) return connection;

    try {
        connection = await amqplib.connect(process.env.RABBIT_URL);
        console.log('Connected to RabbitMQ');
        channel = await connection.createChannel();
        return connection;
    } catch (error) {
        console.error('Error connecting to RabbitMQ:', error.message || error);
        connection = null;
        channel = null;
        return null;
    }
}

async function subscribeToQueue(queueName, callback) {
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