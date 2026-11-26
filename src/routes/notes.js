const express = require('express');
const multer = require('multer');
const Note = require('../models/note');
const requireAuth = require('../middleware/auth');
const { bucket } = require('../storage');

const router = express.Router();
const ALLOWED_FILE_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'text/plain'
]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (ALLOWED_FILE_TYPES.has(file.mimetype)) return callback(null, true);
    const error = new Error('Chỉ chấp nhận tệp PDF, PNG, JPEG hoặc TXT');
    error.status = 400;
    return callback(error);
  }
});

router.use(requireAuth);

function readNote(body, requireTitle = true) {
  const { title, content = '', tags = [] } = body ?? {};
  if (requireTitle && (typeof title !== 'string' || !title.trim())) return null;
  if (title !== undefined && typeof title !== 'string') return null;
  if (typeof content !== 'string') return null;
  if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string')) return null;
  return { title, content, tags };
}

router.get('/', async (req, res) => {
  const filter = { owner: req.user.sub };
  if (req.query.tag) filter.tags = String(req.query.tag);
  const notes = await Note.find(filter).sort({ createdAt: -1 }).limit(50);
  return res.json(notes);
});

router.get('/:id', async (req, res) => {
  const note = await Note.findOne({ _id: req.params.id, owner: req.user.sub });
  if (!note) return res.status(404).json({ error: 'Không tìm thấy ghi chú' });
  return res.json(note);
});

router.post('/', async (req, res) => {
  const input = readNote(req.body);
  if (!input) return res.status(400).json({ error: 'Dữ liệu ghi chú không hợp lệ' });
  const note = await Note.create({ ...input, owner: req.user.sub });
  return res.status(201).json(note);
});

router.put('/:id', async (req, res) => {
  const input = readNote(req.body);
  if (!input) return res.status(400).json({ error: 'Dữ liệu ghi chú không hợp lệ' });
  const note = await Note.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.sub },
    input,
    { new: true, runValidators: true }
  );
  if (!note) return res.status(404).json({ error: 'Không tìm thấy ghi chú' });
  return res.json(note);
});

router.delete('/:id', async (req, res) => {
  const note = await Note.findOneAndDelete({ _id: req.params.id, owner: req.user.sub });
  if (!note) return res.status(404).json({ error: 'Không tìm thấy ghi chú' });
  return res.status(204).end();
});

router.post('/:id/attachment', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Thiếu tệp ở trường "file"' });
  const note = await Note.findOne({ _id: req.params.id, owner: req.user.sub });
  if (!note) return res.status(404).json({ error: 'Không tìm thấy ghi chú' });

  const safeName = req.file.originalname.normalize('NFD').replace(/[^\w.-]/g, '_') || 'attachment';
  const path = `${note._id}/${Date.now()}-${safeName}`;
  const storageBucket = bucket();
  const { error } = await storageBucket.upload(path, req.file.buffer, {
    contentType: req.file.mimetype
  });
  if (error) throw error;

  note.attachmentUrl = storageBucket.getPublicUrl(path).data.publicUrl;
  await note.save();
  return res.json(note);
});

module.exports = router;
