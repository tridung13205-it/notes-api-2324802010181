const app = require('../src/app');
const { connectDB } = require('../src/db');

let ready;

module.exports = async function handler(req, res) {
  ready ??= connectDB(process.env.MONGODB_URI, { maxPoolSize: 10 }).catch((error) => {
    ready = undefined;
    throw error;
  });

  try {
    await ready;
  } catch (error) {
    console.error('MongoDB connection failed:', error.name);
    res.status(503).json({ error: 'Cơ sở dữ liệu tạm thời không khả dụng' });
    return;
  }

  return app(req, res);
};
