require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./db');

const PORT = process.env.PORT || 3000;

if (!process.env.JWT_SECRET) {
  console.error('Thiếu biến môi trường JWT_SECRET');
  process.exit(1);
}

connectDB(process.env.MONGODB_URI)
  .then(() => app.listen(PORT, () => console.log(`API đang chạy tại cổng ${PORT}`)))
  .catch((err) => {
    console.error('Không khởi động được API:', err.message);
    process.exit(1);
  });
