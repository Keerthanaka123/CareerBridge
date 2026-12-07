const mongoose = require('mongoose');

/**
 * Connect to MongoDB (Atlas or local instance).
 * Uses MONGO_URI from environment variables.
 */
const connectDB = async (uriOverride = null) => {
  const uri = uriOverride || process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  const conn = await mongoose.connect(uri, {
    autoIndex: true,
  });

  if (process.env.NODE_ENV !== 'test') {
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  }
  return conn;
};

module.exports = connectDB;
