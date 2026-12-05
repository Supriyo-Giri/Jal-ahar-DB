import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';

async function inspectCluster() {
  try {
    await connectDB();
    const admin = mongoose.connection.db.admin();
    const { databases } = await admin.listDatabases();

    console.log('\nDatabases & collections in your MongoDB cluster:\n');
    for (const dbInfo of databases) {
      if (['admin', 'local', 'config'].includes(dbInfo.name)) continue;

      const db = mongoose.connection.useDb(dbInfo.name).db;
      const collections = await db.listCollections().toArray();
      console.log(`- Database: ${dbInfo.name}`);

      if (collections.length === 0) {
        console.log('    (no collections)');
        continue;
      }

      for (const col of collections) {
        const count = await db.collection(col.name).estimatedDocumentCount();
        console.log(`    - ${col.name}: ${count} document(s)`);
      }
    }
  } catch (err) {
    console.error('Failed to inspect MongoDB:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

inspectCluster();

