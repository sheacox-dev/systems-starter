// SERVER LAYER
// This file runs on your computer (not in the browser). It listens for HTTP
// requests from the browser and decides how to answer them.

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// CORS (Cross-Origin Resource Sharing) lets a page served from a different
// address (for example, a file opened from disk or another port) call this API.
app.use(cors());

// Turn JSON request bodies into a JavaScript object at req.body.
app.use(express.json());

// Log every incoming request to the console, with its status code once it's done.
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`${new Date().toISOString()}  ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms)`);
  });
  next();
});

// Serve the frontend files (index.html, app.js, styles.css) from the public/ folder.
app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Message Wall running at http://localhost:${PORT}`);
});
