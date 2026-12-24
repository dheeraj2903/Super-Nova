const amqplib = require('amqplib');

let channel, connection;
let isReconnecting = false;
const subscriptions = [];


async function connect() {
    
    if (connection) return connection;

    try {
        connection = await amqplib.connect(process.env.RABBIT_URL);
        console.log('Connection to RabbitMQ');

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
    } catch (error) {
        connection = null;
        channel = null;
        console.error('Error conncetion to RabbitMQ', error)
    }
}


async function publishToQueue(queueName, data = {} ) {
    if (!channel || !connection) await connect();
    if (!channel) return;

    await channel.assertQueue(queueName, {
        durable: true
    });

    channel.sendToQueue(queueName, Buffer.from(JSON.stringify(data)), { persistent: true });
    console.log('Message sent to queue:', queueName);
}


async function subscribeToQueue(queueName, callback) {
    if (!subscriptions.some((sub) => sub.queueName === queueName && sub.callback === callback)) {
        subscriptions.push({ queueName, callback });
    }
    
    if (!channel || !connection) await connect();
    if (!channel) return;
    
    await channel.assertQueue(queueName, {
        durable: true
    });

    channel.consume(queueName, async (msg) => {
        if (msg !== null) {
            try {
                const data = JSON.parse(msg.content.toString());
                await callback(data);
                channel.ack(msg);
            } catch (error) {
                console.error('Error processing message from queue:', queueName, error);
                channel.nack(msg, false, false);
            }
        }
    })
}

module.exports = {
    connect,
    publishToQueue,
    subscribeToQueue
}