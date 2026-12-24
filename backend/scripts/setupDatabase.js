// Creates the database, or brings an older one up to date. Existing data is kept,
// and it is safe to run more than once.
require('dotenv').config({ quiet: true });
const fs = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');

// Columns added to "notes" after the first version of the app
const NEW_NOTE_COLUMNS = {
  color: "VARCHAR(20) NOT NULL DEFAULT 'lilac'",
  category: "VARCHAR(40) NOT NULL DEFAULT ''",
  is_pinned: 'BOOLEAN NOT NULL DEFAULT FALSE',
  deleted_at: 'TIMESTAMP NULL DEFAULT NULL',
  board_x: 'FLOAT NULL DEFAULT NULL',
  board_y: 'FLOAT NULL DEFAULT NULL',
};

async function addMissingColumns(connection) {
  const [rows] = await connection.query('SHOW COLUMNS FROM notes');
  const existing = new Set(rows.map((row) => row.Field));

  for (const [name, definition] of Object.entries(NEW_NOTE_COLUMNS)) {
    if (!existing.has(name)) {
      await connection.query(`ALTER TABLE notes ADD COLUMN ${name} ${definition}`);
      console.log(`Added column notes.${name}`);
    }
  }
}

async function main() {
  const database = process.env.DB_NAME;
  if (!database) throw new Error('DB_NAME is missing in .env');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    allowPublicKeyRetrieval: process.env.DB_HOST === 'localhost', // see src/config/db.js
    multipleStatements: true, // schema.sql holds several statements
  });

  try {
    await connection.query('CREATE DATABASE IF NOT EXISTS ??', [database]);
    await connection.query('USE ??', [database]);
    const schema = await fs.readFile(path.join(__dirname, '../database/schema.sql'), 'utf8');
    await connection.query(schema);
    await addMissingColumns(connection);
    console.log(`Database "${database}" is ready`);
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error('Database setup failed:', err.message);
  process.exitCode = 1;
});
