const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-automated-checks';

const { createApp } = require('../src/app');
const User = require('../src/models/user');
const Note = require('../src/models/note');

async function withServer(app, callback) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    return await callback(baseUrl);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

function authHeader(userId = 'user-a') {
  const token = jwt.sign({ sub: userId, email: 'a@example.com' }, process.env.JWT_SECRET, {
    expiresIn: '1h'
  });
  return { authorization: `Bearer ${token}` };
}

test('GET / giữ route cũ và thêm header bảo mật', { concurrency: false }, async () => {
  await withServer(createApp(), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.message, 'Xin chào từ đám mây!');
    assert.ok(response.headers.get('x-content-type-options'));
  });
});

test('GET /notes không có token trả 401', { concurrency: false }, async () => {
  await withServer(createApp(), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/notes`);
    assert.equal(response.status, 401);
  });
});

test('login từ chối payload NoSQL injection mà không truy vấn user', { concurrency: false }, async () => {
  const originalFindOne = User.findOne;
  let queried = false;
  User.findOne = async () => {
    queried = true;
    return null;
  };

  try {
    await withServer(createApp(), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: { $gt: '' }, password: 'x' })
      });
      assert.equal(response.status, 401);
      assert.equal(queried, false);
    });
  } finally {
    User.findOne = originalFindOne;
  }
});

test('login hợp lệ cấp JWT có thời hạn một giờ', { concurrency: false }, async () => {
  const originalFindOne = User.findOne;
  const passwordHash = await bcrypt.hash('matkhau123', 4);
  User.findOne = async () => ({
    _id: { toString: () => 'user-a' },
    email: 'sv1@tdmu.edu.vn',
    passwordHash
  });

  try {
    await withServer(createApp(), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'sv1@tdmu.edu.vn', password: 'matkhau123' })
      });
      assert.equal(response.status, 200);
      const { token } = await response.json();
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      assert.equal(payload.sub, 'user-a');
      assert.ok(payload.exp - payload.iat <= 3600);
    });
  } finally {
    User.findOne = originalFindOne;
  }
});

test('GET /notes/:id luôn lọc theo owner và trả 404 khi không thuộc sở hữu', { concurrency: false }, async () => {
  const originalFindOne = Note.findOne;
  let receivedFilter;
  Note.findOne = async (filter) => {
    receivedFilter = filter;
    return null;
  };

  try {
    await withServer(createApp(), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/notes/507f1f77bcf86cd799439011`, {
        headers: authHeader('user-b')
      });
      assert.equal(response.status, 404);
      assert.deepEqual(receivedFilter, {
        _id: '507f1f77bcf86cd799439011',
        owner: 'user-b'
      });
    });
  } finally {
    Note.findOne = originalFindOne;
  }
});

test('POST /notes gán owner từ JWT, không nhận owner từ body', { concurrency: false }, async () => {
  const originalCreate = Note.create;
  let created;
  Note.create = async (input) => {
    created = input;
    return { _id: 'note-1', ...input };
  };

  try {
    await withServer(createApp(), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/notes`, {
        method: 'POST',
        headers: { ...authHeader('user-a'), 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'Bảo mật', content: 'JWT', tags: ['security'], owner: 'user-b' })
      });
      assert.equal(response.status, 201);
      assert.equal(created.owner, 'user-a');
    });
  } finally {
    Note.create = originalCreate;
  }
});

test('upload từ chối loại tệp không nằm trong danh sách an toàn', { concurrency: false }, async () => {
  await withServer(createApp(), async (baseUrl) => {
    const form = new FormData();
    form.append('file', new Blob(['<svg></svg>'], { type: 'image/svg+xml' }), 'test.svg');
    const response = await fetch(`${baseUrl}/notes/507f1f77bcf86cd799439011/attachment`, {
      method: 'POST',
      headers: authHeader('user-a'),
      body: form
    });
    assert.equal(response.status, 400);
  });
});

test('request auth thứ 21 trong 15 phút bị giới hạn 429', { concurrency: false }, async () => {
  const originalFindOne = User.findOne;
  User.findOne = async () => null;

  try {
    await withServer(createApp(), async (baseUrl) => {
      const statuses = [];
      for (let index = 0; index < 21; index += 1) {
        const response = await fetch(`${baseUrl}/auth/login`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email: 'a@b.cc', password: 'saimatkhau' })
        });
        statuses.push(response.status);
      }
      assert.equal(statuses[19], 401);
      assert.equal(statuses[20], 429);
    });
  } finally {
    User.findOne = originalFindOne;
  }
});
