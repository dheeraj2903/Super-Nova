const { Server } = require("socket.io");
const jwt = require('jsonwebtoken');
const cookie = require('cookie')
const agent = require('../agent/agent');


async function initSocketServer(httpServer) {

    const io = new Server(httpServer, {
        cors: {
            origin: process.env.FRONTEND_URL || 'http://localhost:5173',
            credentials: true
        }
    })

    io.use((socket, next) => {

        const cookies = socket.handshake.headers?.cookie;

        /* const { token } = cookies ? cookie.parseCookie(cookies) : {}; Use this in new Version of cookie */

        const { token } = cookies ? cookie.parse(cookies) : {};  /* used older version of cookie */

        if (!token) {
            return next( new Error('Token not provided'))
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            socket.user = decoded;
            socket.token = token;

            next();

        } catch (err) {
            next(new Error('Invalid token'))
        }
    })

    io.on('connection', (socket) => {
        console.log("A user connected")

        socket.on('message', async (data) => {
            try {
                const agentResponse = await agent.invoke({
                    messages: [
                        {
                            role: 'user',
                            content: data
                        }
                    ]
                }, {
                    metadata: {
                        token: socket.token
                    }
                })

                const lastMessage = agentResponse.messages[ agentResponse.messages.length - 1 ]

                socket.emit('message', lastMessage.content)
            } catch (err) {
                console.error("AI Buddy error:", err?.message || err);
                socket.emit('message', 'Something went wrong. Please try again.')
            }
        })
    })
}


module.exports = { initSocketServer }