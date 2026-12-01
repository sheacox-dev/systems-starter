// DATABASE LAYER
// SQLite stores everything in a single file (messages.db) next to this code.
// Because the data lives on disk, messages survive page refreshes and server restarts.

const { DatabaseSync } = require('node:sqlite'); // built into Node 22.13+; no extra install
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, 'messages.db'));

// Create the table the first time the server runs. IF NOT EXISTS makes this safe to re-run.
db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    content    TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`);

// Prepared statements use "?" placeholders, so user text is never pasted into the SQL itself.
// That prevents SQL injection.
const insertStmt = db.prepare('INSERT INTO messages (content) VALUES (?)');
const selectAllStmt = db.prepare('SELECT id, content, created_at FROM messages ORDER BY id DESC');
const selectOneStmt = db.prepare('SELECT id, content, created_at FROM messages WHERE id = ?');

function getAllMessages() {
  return selectAllStmt.all();
}

function addMessage(content) {
  const result = insertStmt.run(content);
  return selectOneStmt.get(result.lastInsertRowid);
}

module.exports = { getAllMessages, addMessage };
