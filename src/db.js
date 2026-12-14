const mongoose = require('mongoose');

async function connectDB(uri, retriesOrOptions = 5, options = {}) {
  if (!uri) throw new Error('Thiếu biến môi trường MONGODB_URI');
  if (mongoose.connection.readyState === 1) return;

  const retries = typeof retriesOrOptions === 'number' ? retriesOrOptions : 5;
  const connectionOptions = typeof retriesOrOptions === 'object'
    ? retriesOrOptions
    : options;

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
        ...connectionOptions
      });
      console.log('Đã kết nối MongoDB Atlas');
      return;
    } catch (error) {
      if (attempt === retries) throw error;
      const wait = 500 * 2 ** attempt;
      console.warn(
        `Kết nối lần ${attempt} thất bại (${error.name}); thử lại sau ${wait} ms`
      );
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
}

module.exports = { connectDB };
