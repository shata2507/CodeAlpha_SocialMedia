const express = require('express');
const db = require('../database');
const { authRequired, authOptional } = require('../middleware/auth');

const router = express.Router();

function decoratePosts(rows, currentUserId) {
  return rows.map((p) => {
    const likeCount = db.prepare('SELECT COUNT(*) c FROM likes WHERE post_id = ?').get(p.id).c;
    const commentCount = db.prepare('SELECT COUNT(*) c FROM comments WHERE post_id = ?').get(p.id).c;
    let liked = false;
    if (currentUserId) {
      liked = !!db
        .prepare('SELECT id FROM likes WHERE post_id = ? AND user_id = ?')
        .get(p.id, currentUserId);
    }
    return { ...p, likeCount, commentCount, liked };
  });
}

router.get('/', authOptional, (req, res) => {
  const { user, feed } = req.query;
  let rows;
  if (feed === 'following' && req.user) {
    rows = db
      .prepare(
        `SELECT p.*, u.username, u.avatar
         FROM posts p JOIN users u ON u.id = p.user_id
         WHERE p.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)
            OR p.user_id = ?
         ORDER BY p.created_at DESC LIMIT 100`
      )
      .all(req.user.id, req.user.id);
  } else if (user) {
    rows = db
      .prepare(
        `SELECT p.*, u.username, u.avatar
         FROM posts p JOIN users u ON u.id = p.user_id
         WHERE u.username = ?
         ORDER BY p.created_at DESC LIMIT 100`
      )
      .all(user);
  } else {
    rows = db
      .prepare(
        `SELECT p.*, u.username, u.avatar
         FROM posts p JOIN users u ON u.id = p.user_id
         ORDER BY p.created_at DESC LIMIT 100`
      )
      .all();
  }
  res.json(decoratePosts(rows, req.user?.id));
});

router.get('/:id', authOptional, (req, res) => {
  const p = db
    .prepare(
      `SELECT p.*, u.username, u.avatar
       FROM posts p JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`
    )
    .get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Post not found' });
  res.json(decoratePosts([p], req.user?.id)[0]);
});

router.post('/', authRequired, (req, res) => {
  const { content, image } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ error: 'Content required' });
  if (content.length > 2000) return res.status(400).json({ error: 'Content too long' });
  const result = db
    .prepare('INSERT INTO posts (user_id, content, image) VALUES (?, ?, ?)')
    .run(req.user.id, content.trim(), image || '');
  res.json({ ok: true, id: result.lastInsertRowid });
});

router.delete('/:id', authRequired, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.user_id !== req.user.id) return res.status(403).json({ error: 'Not your post' });
  db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

router.post('/:id/like', authRequired, (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  try {
    db.prepare('INSERT INTO likes (post_id, user_id) VALUES (?, ?)').run(
      req.params.id,
      req.user.id
    );
  } catch (e) {
    if (!String(e.message).includes('UNIQUE')) throw e;
  }
  const c = db.prepare('SELECT COUNT(*) c FROM likes WHERE post_id = ?').get(req.params.id).c;
  res.json({ ok: true, liked: true, likeCount: c });
});

router.delete('/:id/like', authRequired, (req, res) => {
  db.prepare('DELETE FROM likes WHERE post_id = ? AND user_id = ?').run(
    req.params.id,
    req.user.id
  );
  const c = db.prepare('SELECT COUNT(*) c FROM likes WHERE post_id = ?').get(req.params.id).c;
  res.json({ ok: true, liked: false, likeCount: c });
});

module.exports = router;
