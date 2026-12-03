const mongoose = require('mongoose');

async function connectDB(uri, options = {}) {
  if (!uri) throw new Error('Thiếu biến môi trường MONGODB_URI');
  if (mongoose.connection.readyState === 1) return;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, ...options });
  console.log('Đã kết nối MongoDB Atlas');
}

module.exports = { connectDB };
