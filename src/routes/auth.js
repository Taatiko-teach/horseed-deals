const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { protect } = require('../middleware/auth');

router.post('/register', async (req, res, next) => {
  try {
    const { full_name, email, phone, password } = req.body;
    if (!full_name || !email || !password || String(password).length < 8) {
      return res.status(400).json({ message: 'Full name, email and password (at least 8 characters) are required.' });
    }
    const hash = await bcrypt.hash(password, 12);
    const [result] = await db.execute(
      'INSERT INTO users (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [full_name.trim(), email.trim().toLowerCase(), phone || null, hash, 'customer']
    );
    res.status(201).json({ message: 'Customer account created.', user_id: result.insertId });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email already registered.' });
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
    const [rows] = await db.execute('SELECT * FROM users WHERE email = ? LIMIT 1', [email.trim().toLowerCase()]);
    if (!rows.length || !rows[0].is_active || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }
    const user = rows[0];
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
    res.json({ token, user: { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone, role: user.role } });
  } catch (error) { next(error); }
});

router.get('/me', protect, (req, res) => res.json({ user: req.user }));
module.exports = router;
