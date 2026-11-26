const express = require('express');
const os = require('os');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const notesRouter = require('./routes/notes');
const authRouter = require('./routes/auth');

mongoose.set('sanitizeFilter', true);

function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  app.use('/auth', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false
  }), authRouter);

  app.get('/', (req, res) => {
    res.json({
      message: 'Xin chào từ đám mây!',
      host: os.hostname(),
      platform: `${os.type()} ${os.release()}`,
      cpus: os.cpus().length,
      memoryGB: Number((os.totalmem() / 1024 ** 3).toFixed(1)),
      uptimeSec: Math.round(os.uptime()),
      time: new Date().toISOString()
    });
  });

  app.use('/notes', notesRouter);

  app.use((err, req, res, next) => {
    const clientError = ['ValidationError', 'CastError', 'MulterError'].includes(err.name)
      || err.code === 'LIMIT_FILE_SIZE'
      || err.type === 'entity.too.large'
      || err.status === 400;
    if (!clientError) console.error(err);
    res.status(clientError ? 400 : 500).json({
      error: clientError ? err.message : 'Lỗi máy chủ nội bộ'
    });
  });

  return app;
}

const app = createApp();
module.exports = app;
module.exports.createApp = createApp;
