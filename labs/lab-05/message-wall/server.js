// SERVER LAYER
// This file runs on your computer (not in the browser). It listens for HTTP
// requests from the browser and decides how to answer them.

const express = require('express');
const cors = require('cors');
const path = require('path');
const { getAllMessages, addMessage } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_LENGTH = 280; // "short" messages, like a sticky note

// CORS (Cross-Origin Resource Sharing) lets a page served from a different
// address (for example, a file opened from disk or another port) call this API.
app.use(cors());

// Log every incoming request to the console, with its status code once it's done.
// (Registered before the JSON parser so even requests with broken JSON get logged.)
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`${new Date().toISOString()}  ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms)`);
  });
  next();
});

// Turn JSON request bodies into a JavaScript object at req.body.
app.use(express.json());

// Serve the frontend files (index.html, app.js, styles.css) from the public/ folder.
app.use(express.static(path.join(__dirname, 'public')));

// ---------- API routes ----------

// GET /messages -> 200 OK with a JSON array of every message (newest first).
app.get('/messages', (req, res) => {
  try {
    res.status(200).json(getAllMessages());
  } catch (err) {
    console.error('Failed to read messages:', err);
    res.status(500).json({ error: 'Could not load messages' });
  }
});

// POST /messages with body {"content": "..."} -> 201 Created with the saved message.
app.post('/messages', (req, res) => {
  const content = req.body?.content;

  // 400 Bad Request: the client sent something we can't accept.
  if (typeof content !== 'string' || content.trim() === '') {
    return res.status(400).json({ error: 'Field "content" is required and must be non-empty text' });
  }
  if (content.length > MAX_LENGTH) {
    return res.status(400).json({ error: `Message must be ${MAX_LENGTH} characters or fewer` });
  }

  try {
    const saved = addMessage(content.trim());
    res.status(201).json(saved);
  } catch (err) {
    // 500 Internal Server Error: something went wrong on our side.
    console.error('Failed to save message:', err);
    res.status(500).json({ error: 'Could not save message' });
  }
});

// 404 Not Found for any other URL.
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Malformed JSON in a request body -> 400 instead of a crash.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Message Wall running at http://localhost:${PORT}`);
});
