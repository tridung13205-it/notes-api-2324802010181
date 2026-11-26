const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user');

const router = express.Router();

function readCredentials(body) {
  const { email, password } = body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') return null;

  const normalizedEmail = email.toLowerCase().trim();
  const passwordBytes = Buffer.byteLength(password, 'utf8');
  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)
    || password.length < 8
    || passwordBytes > 72) return null;
  return { email: normalizedEmail, password };
}

router.post('/register', async (req, res) => {
  const cred = readCredentials(req.body);
  if (!cred) {
    return res.status(400).json({ error: 'Cần email hợp lệ và mật khẩu từ 8 ký tự' });
  }

  if (await User.exists({ email: cred.email })) {
    return res.status(409).json({ error: 'Email đã được đăng ký' });
  }

  const passwordHash = await bcrypt.hash(cred.password, 10);
  try {
    const user = await User.create({ email: cred.email, passwordHash });
    return res.status(201).json({ id: user._id, email: user.email });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ error: 'Email đã được đăng ký' });
    }
    throw error;
  }
});

router.post('/login', async (req, res) => {
  const cred = readCredentials(req.body);
  const user = cred && (await User.findOne({ email: cred.email }));
  const ok = user && (await bcrypt.compare(cred.password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: 'Sai email hoặc mật khẩu' });

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ error: 'Máy chủ chưa cấu hình xác thực' });
  }

  const token = jwt.sign(
    { sub: user._id.toString(), email: user.email },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
  return res.json({ token });
});

module.exports = router;
