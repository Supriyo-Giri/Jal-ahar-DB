import dns from 'node:dns';
import mongoose from 'mongoose';

/**
 * Configure Node's c-ares DNS resolver for mongodb+srv:// connections.
 * Prevents `querySrv ECONNREFUSED` errors on Windows/local DNS resolvers.
 */
function configureDnsForSrv(uri) {
  const rawServers = process.env.DNS_SERVERS?.trim();
  if (rawServers === 'system') {
    return;
  }

  dns.setDefaultResultOrder('ipv4first');

  if (rawServers) {
    const servers = rawServers
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (servers.length > 0) {
      dns.setServers(servers);
    }
    return;
  }

  if (uri.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
}

/**
 * Connect to MongoDB using MONGODB_URI (and optional MONGODB_DB_NAME).
 */
export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not set');
  }

  configureDnsForSrv(uri);

  const options = {};
  if (process.env.MONGODB_DB_NAME) {
    options.dbName = process.env.MONGODB_DB_NAME;
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, options);
  return mongoose.connection;
}

/**
 * Gracefully close the active MongoDB connection.
 */
export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

