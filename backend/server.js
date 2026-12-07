require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const config = require('./config/env');

const startServer = async () => {
  try {
    if (!config.jwtSecret) {
      throw new Error('JWT_SECRET must be defined in backend/.env');
    }
    await connectDB();
    app.listen(config.port, () => {
      console.log(`CareerBridge backend running on port ${config.port} (${config.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start CareerBridge backend:', error.message);
    process.exit(1);
  }
};

startServer();
