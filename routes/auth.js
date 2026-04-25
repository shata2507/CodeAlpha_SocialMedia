const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../database');
const { signToken, authRequired } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { username, email, password, bio } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'username, email, and password are required' });
  }
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return res
      .status(400)
      .json({ error: 'Username must be 3-20 chars (letters, numbers, underscore)' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const existsEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existsEmail) return res.status(409).json({ error: 'Email already registered' });
  const existsUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existsUser) return res.status(409).json({ error: 'Username already taken' });

  const hash = await bcrypt.hash(password, 10);
  const result = db
    .prepare('INSERT INTO users (username, email, password, bio) VALUES (?, ?, ?, ?)')
    .run(username, email.toLowerCase(), hash, bio || '');

  const user = { id: result.lastInsertRowid, username, email: email.toLowerCase() };
  const token = signToken(user);
  res.json({ user, token });
});

router.post('/login', async (req, res) => {
  const { identifier, password } = req.body;
  if (!identifier || !password) {
    return res.status(400).json({ error: 'identifier (email or username) and password required' });
  }
  const user = db
    .prepare('SELECT * FROM users WHERE email = ? OR username = ?')
    .get(identifier.toLowerCase(), identifier);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

  const safeUser = { id: user.id, username: user.username, email: user.email };
  const token = signToken(safeUser);
  res.json({ user: safeUser, token });
});

router.get('/me', authRequired, (req, res) => {
  const user = db
    .prepare('SELECT id, username, email, bio, avatar, created_at FROM users WHERE id = ?')
    .get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

module.exports = router;
