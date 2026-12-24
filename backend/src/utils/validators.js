const AppError = require('./AppError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores everything after 72 bytes

function requireText(value, label, maxLength) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) throw new AppError(`${label} is required`, 400);
  if (text.length > maxLength) {
    throw new AppError(`${label} must be at most ${maxLength} characters`, 400);
  }
  return text;
}

function requireEmail(value) {
  // Lowercase first: a few letters, such as İ, become longer
  const email = requireText(typeof value === 'string' ? value.toLowerCase() : '', 'Email', 150);
  if (!EMAIL_PATTERN.test(email)) throw new AppError('Email is not valid', 400);
  return email;
}

function requireNewPassword(value) {
  if (typeof value !== 'string' || value.length < MIN_PASSWORD) {
    throw new AppError(`Password must be at least ${MIN_PASSWORD} characters`, 400);
  }
  if (Buffer.byteLength(value) > MAX_PASSWORD_BYTES) {
    throw new AppError('Password is too long', 400);
  }
  return value;
}

// Reads an id from the URL. A wrong id gets the same answer as a missing row.
function requireId(value, label) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new AppError(`${label} not found`, 404);
  return id;
}

function requireBoolean(value, label) {
  if (typeof value !== 'boolean') throw new AppError(`${label} must be true or false`, 400);
  return value;
}

function requirePercent(value, label) {
  if (typeof value !== 'number' || value < 0 || value > 100) {
    throw new AppError(`${label} must be a number from 0 to 100`, 400);
  }
  return value;
}

module.exports = {
  requireText,
  requireEmail,
  requireNewPassword,
  requireId,
  requireBoolean,
  requirePercent,
};
