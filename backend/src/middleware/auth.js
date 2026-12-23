const AppError = require('../utils/AppError');
const { verifyToken } = require('../utils/token');

// Protects a route: the request must carry "Authorization: Bearer <token>"
module.exports = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new AppError('Not authorized, token missing', 401));

  try {
    req.user = verifyToken(token);
    return next();
  } catch {
    return next(new AppError('Invalid or expired token', 401));
  }
};
