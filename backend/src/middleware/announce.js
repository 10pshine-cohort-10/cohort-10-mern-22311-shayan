const { notifyUser } = require('../config/socket');

// After a successful change, tells the user's other open tabs about it
module.exports = (event) => (req, res, next) => {
  if (req.method !== 'GET') {
    res.on('finish', () => {
      if (res.statusCode < 400) notifyUser(req.user.id, event, req.get('X-Socket-Id'));
    });
  }
  next();
};
