const express = require('express');
const db = require('../database');
const { authRequired, authOptional } = require('../middleware/auth');

const router = express.Router();

router.get('/search', (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.json([]);
  const users = db
    .prepare(
      'SELECT id, username, bio, avatar FROM users WHERE username LIKE ? ORDER BY username LIMIT 20'
    )
    .all(`%${q}%`);
  res.json(users);
});

router.get('/:username', authOptional, (req, res) => {
  const u = db
    .prepare('SELECT id, username, bio, avatar, created_at FROM users WHERE username = ?')
    .get(req.params.username);
  if (!u) return res.status(404).json({ error: 'User not found' });

  const followers = db
    .prepare('SELECT COUNT(*) c FROM follows WHERE following_id = ?')
    .get(u.id).c;
  const following = db
    .prepare('SELECT COUNT(*) c FROM follows WHERE follower_id = ?')
    .get(u.id).c;
  const postCount = db.prepare('SELECT COUNT(*) c FROM posts WHERE user_id = ?').get(u.id).c;

  let isFollowing = false;
  if (req.user) {
    const f = db
      .prepare('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?')
      .get(req.user.id, u.id);
    isFollowing = !!f;
  }

  res.json({ ...u, followers, following, postCount, isFollowing });
});

router.put('/me', authRequired, (req, res) => {
  const { bio, avatar } = req.body;
  db.prepare('UPDATE users SET bio = COALESCE(?, bio), avatar = COALESCE(?, avatar) WHERE id = ?').run(
    bio === undefined ? null : bio,
    avatar === undefined ? null : avatar,
    req.user.id
  );
  res.json({ ok: true });
});

router.post('/:id/follow', authRequired, (req, res) => {
  const targetId = parseInt(req.params.id, 10);
  if (targetId === req.user.id) return res.status(400).json({ error: 'Cannot follow yourself' });
  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(targetId);
  if (!target) return res.status(404).json({ error: 'User not found' });

  try {
    db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)').run(
      req.user.id,
      targetId
    );
  } catch (e) {
    if (!String(e.message).includes('UNIQUE')) throw e;
  }
  res.json({ ok: true, following: true });
});

router.delete('/:id/follow', authRequired, (req, res) => {
  db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(
    req.user.id,
    parseInt(req.params.id, 10)
  );
  res.json({ ok: true, following: false });
});

router.get('/:id/followers', (req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.avatar, u.bio
       FROM follows f JOIN users u ON u.id = f.follower_id
       WHERE f.following_id = ?
       ORDER BY f.created_at DESC`
    )
    .all(parseInt(req.params.id, 10));
  res.json(rows);
});

router.get('/:id/following', (req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.avatar, u.bio
       FROM follows f JOIN users u ON u.id = f.following_id
       WHERE f.follower_id = ?
       ORDER BY f.created_at DESC`
    )
    .all(parseInt(req.params.id, 10));
  res.json(rows);
});

module.exports = router;
