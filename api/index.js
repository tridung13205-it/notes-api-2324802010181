const app = require('../src/app');
const mongoose = require('mongoose');
const { connectDB } = require('../src/db');

let ready;

module.exports = async function handler(req, res) {
  if (ready && ![1, 2].includes(mongoose.connection.readyState)) {
    ready = undefined;
  }

  ready ??= connectDB(process.env.MONGODB_URI, 1, { maxPoolSize: 10 }).catch((error) => {
    ready = undefined;
    console.error('Không kết nối được cơ sở dữ liệu:', error.name);
  });

  await ready;
  return app(req, res);
};
