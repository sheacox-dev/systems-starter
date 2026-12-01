# Digital Message Wall

Post short messages (like sticky notes) and see everyone's messages. Messages are saved in SQLite, so they're still there after you refresh the page or restart the server.

## Run it

Requires Node.js 22.13 or newer (for the built-in `node:sqlite` module).

```bash
npm install
npm start
```

Then open http://localhost:3000.

## How it's built: three layers

| Layer | Files | Job |
|---|---|---|
| Browser (frontend) | `public/index.html`, `public/app.js`, `public/styles.css` | Shows the form and the notes. Sends `GET /messages` on load and `POST /messages` on submit. |
| Server (backend) | `server.js` | Express app: CORS, request logging, JSON parsing, the API routes, and HTTP status codes. |
| Database | `db.js` → `messages.db` | SQLite file with one table, `messages`. |

## API

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| GET | `/messages` | none | `200` + JSON array of messages | `500` |
| POST | `/messages` | `{"content": "text"}` | `201` + the saved message | `400` (missing, empty, too long, or invalid JSON), `500` |

Any other path returns `404`.

## Database schema

```sql
CREATE TABLE messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  content    TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```
