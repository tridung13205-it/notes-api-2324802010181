require('dotenv').config();
const mongoose = require('mongoose');
const Note = require('../src/models/note');

const pick = (result) => (Array.isArray(result) ? result[0] : result).executionStats;

(async () => {
  if (!process.env.MONGODB_URI) throw new Error('Thiếu biến môi trường MONGODB_URI');
  await mongoose.connect(process.env.MONGODB_URI);
  await Note.syncIndexes();
  const scan = pick(await Note.find({ tags: 'docker' }).hint({ $natural: 1 }).explain('executionStats'));
  const indexed = pick(await Note.find({ tags: 'docker' }).explain('executionStats'));
  console.table({
    'Quét toàn bộ': {
      docsExamined: scan.totalDocsExamined,
      returned: scan.nReturned,
      ms: scan.executionTimeMillis
    },
    'Dùng chỉ mục': {
      docsExamined: indexed.totalDocsExamined,
      returned: indexed.nReturned,
      ms: indexed.executionTimeMillis
    }
  });
  await mongoose.disconnect();
})().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
