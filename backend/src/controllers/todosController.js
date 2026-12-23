const pool = require('../config/db');
const AppError = require('../utils/AppError');
const { requireText, requireId, requireBoolean } = require('../utils/validators');

const MAX_TODOS = 100;

const toTodo = (row) => ({ id: row.id, text: row.text, is_done: Boolean(row.is_done) });

exports.list = async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, text, is_done FROM todos WHERE user_id = ? ORDER BY is_done, id DESC',
    [req.user.id]
  );
  res.json({ todos: rows.map(toTodo) });
};

// Counting and adding happen in one transaction. It locks the user's row first, so two
// requests at the same moment wait for each other and cannot both pass the limit.
async function insertTodo(userId, text) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query('SELECT id FROM users WHERE id = ? FOR UPDATE', [userId]);
    const [[{ count }]] = await connection.query(
      'SELECT COUNT(*) AS count FROM todos WHERE user_id = ?',
      [userId]
    );
    if (count >= MAX_TODOS) {
      throw new AppError(`You can keep up to ${MAX_TODOS} to-dos. Delete some first.`, 400);
    }
    const [result] = await connection.query('INSERT INTO todos (user_id, text) VALUES (?, ?)', [
      userId,
      text,
    ]);
    await connection.commit();
    return result.insertId;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

exports.create = async (req, res) => {
  const text = requireText(req.body?.text, 'To-do', 200);
  const id = await insertTodo(req.user.id, text);
  res.status(201).json({ todo: { id, text, is_done: false } });
};

exports.setDone = async (req, res) => {
  const id = requireId(req.params.id, 'To-do');
  const done = requireBoolean(req.body?.done, 'Done');
  const [result] = await pool.query('UPDATE todos SET is_done = ? WHERE id = ? AND user_id = ?', [
    done,
    id,
    req.user.id,
  ]);
  if (!result.affectedRows) throw new AppError('To-do not found', 404);
  res.json({ id, is_done: done });
};

exports.remove = async (req, res) => {
  const id = requireId(req.params.id, 'To-do');
  const [result] = await pool.query('DELETE FROM todos WHERE id = ? AND user_id = ?', [
    id,
    req.user.id,
  ]);
  if (!result.affectedRows) throw new AppError('To-do not found', 404);
  res.status(204).end();
};
