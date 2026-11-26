require('dotenv').config();
const mongoose = require('mongoose');
const Note = require('../src/models/note');

const TAGS = ['cloud', 'docker', 'nosql', 'security', 'devops', 'java', 'web'];

(async () => {
  if (!process.env.MONGODB_URI) throw new Error('Thiếu biến môi trường MONGODB_URI');
  await mongoose.connect(process.env.MONGODB_URI);
  await Note.deleteMany({ owner: 'seed' });
  const docs = Array.from({ length: 2000 }, (_, i) => ({
    title: `Ghi chú mẫu ${i + 1}`,
    content: 'Dữ liệu thử nghiệm',
    tags: [TAGS[i % 7], TAGS[(i * 3) % 7]],
    owner: 'seed'
  }));
  await Note.insertMany(docs);
  console.log(`Đã chèn ${docs.length} ghi chú`);
  await mongoose.disconnect();
})().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
