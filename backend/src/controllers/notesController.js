const pool = require('../config/db');
const logger = require('../config/logger');
const AppError = require('../utils/AppError');
const sanitizeNote = require('../utils/sanitizeNote');
const { requireText, requireId, requireBoolean, requirePercent } = require('../utils/validators');

const PAGE_SIZE = 12;
const COLORS = ['lilac', 'sky', 'sun', 'coral', 'mint', 'paper'];
const MAX_CATEGORY = 40;
const NOTE_COLUMNS =
  'id, title, content, color, category, is_pinned, deleted_at, board_x, board_y, ' +
  'created_at, updated_at';

// The three lists the user can open. Notes in the trash have a deleted_at date.
const VIEWS = {
  all: 'deleted_at IS NULL',
  pinned: 'deleted_at IS NULL AND is_pinned = TRUE',
  trash: 'deleted_at IS NOT NULL',
};

// Content is stored as HTML. For searching, remove the tags first and then turn &lt; &gt;
// and &amp; back into < > and &, so "strong" or "amp" only match words the user can see.
const PLAIN_CONTENT = `REPLACE(REPLACE(REPLACE(
  REGEXP_REPLACE(content, '<[^>]*>', ''), '&lt;', '<'), '&gt;', '>'), '&amp;', '&')`;

// Every query below also checks user_id, so users can only reach their own notes.

// MySQL stores booleans as 0 and 1
const toNote = (row) => ({ ...row, is_pinned: Boolean(row.is_pinned) });

function readNoteBody(req) {
  const { title, content = '', color = COLORS[0], category = '' } = req.body || {};
  if (typeof content !== 'string') throw new AppError('Content must be text', 400);
  if (!COLORS.includes(color)) throw new AppError('Color is not valid', 400);
  if (typeof category !== 'string' || category.trim().length > MAX_CATEGORY) {
    throw new AppError(`Category must be text of at most ${MAX_CATEGORY} characters`, 400);
  }
  return {
    title: requireText(title, 'Title', 255),
    content: sanitizeNote(content),
    color,
    category: category.trim(),
  };
}

async function findNote(id, userId) {
  const [rows] = await pool.query(
    `SELECT ${NOTE_COLUMNS} FROM notes WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
    [id, userId]
  );
  if (!rows.length) throw new AppError('Note not found', 404);
  return toNote(rows[0]);
}

// Runs an UPDATE or DELETE that should change exactly one note
async function changeOne(sql, params) {
  const [result] = await pool.query(sql, params);
  if (!result.affectedRows) throw new AppError('Note not found', 404);
}

const readText = (value) => (typeof value === 'string' ? value.trim() : '');

// % and _ are wildcards in LIKE, so escape them
function toLikePattern(text) {
  const escaped = text.replace(/[\\%_]/g, String.raw`\$&`);
  return `%${escaped}%`;
}

// Builds the WHERE part of the list query
function buildFilter(userId, query) {
  const view = Object.hasOwn(VIEWS, query.view) ? query.view : 'all';
  const search = readText(query.search);
  const category = readText(query.category);

  const conditions = ['user_id = ?', VIEWS[view]];
  const params = [userId];

  if (category) {
    conditions.push('category = ?');
    params.push(category);
  }
  if (search) {
    conditions.push(`(title LIKE ? OR ${PLAIN_CONTENT} LIKE ?)`);
    params.push(toLikePattern(search), toLikePattern(search));
  }
  return { where: conditions.join(' AND '), params };
}

exports.list = async (req, res) => {
  const page = Math.min(Math.max(Number.parseInt(req.query.page, 10) || 1, 1), 100000);
  const { where, params } = buildFilter(req.user.id, req.query);

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM notes WHERE ${where}`,
    params
  );
  const [rows] = await pool.query(
    `SELECT ${NOTE_COLUMNS} FROM notes WHERE ${where}
     ORDER BY is_pinned DESC, updated_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE]
  );

  res.json({
    notes: rows.map(toNote),
    total,
    page,
    totalPages: Math.max(Math.ceil(total / PAGE_SIZE), 1),
  });
};

// Numbers for the dashboard: totals, categories, and notes created in the last 7 days
exports.stats = async (req, res) => {
  const userId = req.user.id;
  const [[totals], [categories], [week]] = await Promise.all([
    pool.query(
      `SELECT COUNT(*) AS total, COALESCE(SUM(is_pinned), 0) AS pinned
       FROM notes WHERE user_id = ? AND deleted_at IS NULL`,
      [userId]
    ),
    pool.query(
      `SELECT category AS name, COUNT(*) AS count FROM notes
       WHERE user_id = ? AND deleted_at IS NULL AND category <> ''
       GROUP BY category ORDER BY count DESC, name`,
      [userId]
    ),
    pool.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, COUNT(*) AS count FROM notes
       WHERE user_id = ? AND deleted_at IS NULL AND created_at >= CURDATE() - INTERVAL 6 DAY
       GROUP BY day ORDER BY day`,
      [userId]
    ),
  ]);

  res.json({
    total: totals[0].total,
    pinned: Number(totals[0].pinned), // SUM comes back from MySQL as a string
    categories,
    week,
  });
};

exports.get = async (req, res) => {
  res.json({ note: await findNote(requireId(req.params.id, 'Note'), req.user.id) });
};

exports.create = async (req, res) => {
  const { title, content, color, category } = readNoteBody(req);
  const [result] = await pool.query(
    'INSERT INTO notes (user_id, title, content, color, category) VALUES (?, ?, ?, ?, ?)',
    [req.user.id, title, content, color, category]
  );
  logger.info({ userId: req.user.id, noteId: result.insertId }, 'Note created');
  res.status(201).json({ note: await findNote(result.insertId, req.user.id) });
};

exports.update = async (req, res) => {
  const id = requireId(req.params.id, 'Note');
  const { title, content, color, category } = readNoteBody(req);
  await changeOne(
    `UPDATE notes SET title = ?, content = ?, color = ?, category = ?
     WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
    [title, content, color, category, id, req.user.id]
  );
  logger.info({ userId: req.user.id, noteId: id }, 'Note updated');
  res.json({ note: await findNote(id, req.user.id) });
};

exports.setPinned = async (req, res) => {
  const id = requireId(req.params.id, 'Note');
  const pinned = requireBoolean(req.body?.pinned, 'Pinned');
  // Pinning is not an edit, so updated_at keeps its old value
  await changeOne(
    `UPDATE notes SET is_pinned = ?, updated_at = updated_at
     WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
    [pinned, id, req.user.id]
  );
  res.json({ note: await findNote(id, req.user.id) });
};

// Remembers where the user dropped the note on the board
exports.setPosition = async (req, res) => {
  const id = requireId(req.params.id, 'Note');
  const x = requirePercent(req.body?.x, 'x');
  const y = requirePercent(req.body?.y, 'y');
  await changeOne(
    `UPDATE notes SET board_x = ?, board_y = ?, updated_at = updated_at
     WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
    [x, y, id, req.user.id]
  );
  res.status(204).end();
};

// Forgets where the notes were dropped, so the board goes back to neat rows
exports.tidyBoard = async (req, res) => {
  await pool.query(
    'UPDATE notes SET board_x = NULL, board_y = NULL, updated_at = updated_at WHERE user_id = ?',
    [req.user.id]
  );
  res.status(204).end();
};

exports.moveToTrash = async (req, res) => {
  const id = requireId(req.params.id, 'Note');
  await changeOne(
    `UPDATE notes SET deleted_at = NOW(), updated_at = updated_at
     WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
    [id, req.user.id]
  );
  logger.info({ userId: req.user.id, noteId: id }, 'Note moved to trash');
  res.status(204).end();
};

exports.restore = async (req, res) => {
  const id = requireId(req.params.id, 'Note');
  await changeOne(
    `UPDATE notes SET deleted_at = NULL, updated_at = updated_at
     WHERE id = ? AND user_id = ? AND deleted_at IS NOT NULL`,
    [id, req.user.id]
  );
  logger.info({ userId: req.user.id, noteId: id }, 'Note restored');
  res.json({ note: await findNote(id, req.user.id) });
};

// Only works for notes that are already in the trash
exports.deleteForever = async (req, res) => {
  const id = requireId(req.params.id, 'Note');
  await changeOne('DELETE FROM notes WHERE id = ? AND user_id = ? AND deleted_at IS NOT NULL', [
    id,
    req.user.id,
  ]);
  logger.info({ userId: req.user.id, noteId: id }, 'Note deleted forever');
  res.status(204).end();
};
