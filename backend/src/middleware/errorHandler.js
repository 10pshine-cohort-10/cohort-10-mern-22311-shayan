const logger = require('../config/logger');

// Express recognises an error handler by its four parameters, so "next" must stay
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.statusCode || err.status || 500;
  const details = { err, method: req.method, path: req.path };

  if (status >= 500) logger.error(details, err.message);
  else logger.warn({ method: req.method, path: req.path, status }, err.message);

  res.status(status).json({
    success: false,
    // Internal details stay in the logs and are never sent to the client
    message: status >= 500 ? 'Internal server error' : err.message,
  });
}

module.exports = errorHandler;
