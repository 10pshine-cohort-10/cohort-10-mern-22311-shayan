const pino = require('pino');

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  // A failed query carries its full SQL, which can include a password hash
  redact: ['err.sql'],
  transport: process.env.NODE_ENV === 'production' ? undefined : { target: 'pino-pretty' },
});

module.exports = logger;
