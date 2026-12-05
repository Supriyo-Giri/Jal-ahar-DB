import 'dotenv/config';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import WaterRecord from './models/WaterRecord.js';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  try {
    const conn = await connectDB();
    console.log(
      `Connected to MongoDB (db: ${conn.name}, collection: ${WaterRecord.collection.collectionName})`
    );

    const server = app.listen(PORT, () => {
      console.log(`Jal-Ahar API listening on http://localhost:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();

