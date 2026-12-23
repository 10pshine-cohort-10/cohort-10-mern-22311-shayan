require('dotenv').config({ quiet: true });
const http = require('node:http');
const app = require('./app');
const pool = require('./config/db');
const logger = require('./config/logger');
const { startSocket } = require('./config/socket');

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing in .env');

  const connection = await pool.getConnection();
  connection.release();
  logger.info('MySQL connected');

  // Express and Socket.IO share one server and one port
  const server = http.createServer(app);
  startSocket(server);

  server.on('error', (err) => {
    logger.fatal(err, 'Could not start the server');
    process.exitCode = 1;
    pool.end();
  });
  server.listen(PORT, () => logger.info(`Server running on port ${PORT}`));
}

start().catch(async (err) => {
  logger.fatal(err, 'Server failed to start');
  process.exitCode = 1;
  await pool.end();
});
