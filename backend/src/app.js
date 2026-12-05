import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import WaterRecord from './models/WaterRecord.js';
import { createRecordRouter } from './routes/recordRoutes.js';

export function createApp({ model, enableLogging = true } = {}) {
  const app = express();

  app.set('etag', false);
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));

  if (enableLogging && process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/health', (_req, res) => {
    const dbStateMap = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    res.json({
      status: 'ok',
      database: dbStateMap[mongoose.connection.readyState] || 'unknown',
      dbName: mongoose.connection.name || null,
      collection:
        model?.collection?.collectionName ||
        WaterRecord.collection.collectionName,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/records', createRecordRouter(model));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();

