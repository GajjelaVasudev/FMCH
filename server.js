const mongoose = require('mongoose');
const app = require('./src/app');
const connectDB = require('./src/db/db');

const PORT = process.env.PORT || 8000;
let server;

async function startServer() {
    try {
        await connectDB();
        server = app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error.message);
        process.exit(1);
    }
}

async function shutdown(signal) {
    console.log(`${signal} received. Shutting down gracefully...`);
    if (server) {
        server.close(async () => {
            await mongoose.connection.close();
            process.exit(0);
        });
    } else {
        await mongoose.connection.close();
        process.exit(0);
    }
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

void startServer();