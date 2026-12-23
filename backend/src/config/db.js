const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // After MySQL restarts, the first login needs its public key. Asking for the key without
  // TLS is only safe when MySQL runs on this same computer.
  allowPublicKeyRetrieval: process.env.DB_HOST === 'localhost',
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = pool;
