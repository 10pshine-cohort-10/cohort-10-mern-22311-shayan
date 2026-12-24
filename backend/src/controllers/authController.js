const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const logger = require('../config/logger');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/token');
const { requireText, requireEmail, requireNewPassword } = require('../utils/validators');

const SALT_ROUNDS = 10;

// Express 5 passes errors thrown in async handlers to the error middleware by itself,
// so these functions do not need try/catch + next(err).

exports.register = async (req, res) => {
  const body = req.body || {};
  const name = requireText(body.name, 'Name', 100);
  const email = requireEmail(body.email);
  const password = requireNewPassword(body.password);

  const hash = await bcrypt.hash(password, SALT_ROUNDS);

  let result;
  try {
    [result] = await pool.query('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [
      name,
      email,
      hash,
    ]);
  } catch (err) {
    // The UNIQUE key on email makes MySQL reject a second account
    if (err.code === 'ER_DUP_ENTRY') throw new AppError('Email already registered', 409);
    throw err;
  }

  const user = { id: result.insertId, name, email };
  logger.info({ userId: user.id }, 'User registered');
  res.status(201).json({ user, token: signToken(user) });
};

exports.login = async (req, res) => {
  const body = req.body || {};
  const email = requireText(body.email, 'Email', 150).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password) throw new AppError('Password is required', 400);

  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];
  // Same message for both cases, so nobody can find out which emails exist
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Invalid email or password', 401);
  }

  logger.info({ userId: user.id }, 'User logged in');
  res.json({
    user: { id: user.id, name: user.name, email: user.email },
    token: signToken(user),
  });
};

exports.me = async (req, res) => {
  const [rows] = await pool.query('SELECT id, name, email, created_at FROM users WHERE id = ?', [
    req.user.id,
  ]);
  if (!rows.length) throw new AppError('User not found', 404);
  res.json({ user: rows[0] });
};

exports.updateProfile = async (req, res) => {
  const name = requireText(req.body?.name, 'Name', 100);
  await pool.query('UPDATE users SET name = ? WHERE id = ?', [name, req.user.id]);
  logger.info({ userId: req.user.id }, 'Profile updated');
  res.json({ user: { id: req.user.id, name, email: req.user.email } });
};

exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || !currentPassword) {
    throw new AppError('Current password is required', 400);
  }
  requireNewPassword(newPassword);

  const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
  if (!rows.length) throw new AppError('User not found', 404);
  if (!(await bcrypt.compare(currentPassword, rows[0].password))) {
    throw new AppError('Current password is incorrect', 400);
  }

  const hash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  // Only replace the password that was checked above, in case another request changed it since
  const [result] = await pool.query('UPDATE users SET password = ? WHERE id = ? AND password = ?', [
    hash,
    req.user.id,
    rows[0].password,
  ]);
  if (!result.affectedRows) {
    throw new AppError('Your password was just changed somewhere else', 409);
  }
  logger.info({ userId: req.user.id }, 'Password changed');
  res.json({ message: 'Password changed' });
};
