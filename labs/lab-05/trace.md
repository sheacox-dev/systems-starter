# Lab 5 · Part C: Trace

## DevTools notes
- **Method:** POST
- **URL:** http://localhost:3000/messages
- **Status code:** 201 Created
- **Request body (what the browser sent):**
  {"content": "Testing the trace"}
- **Response body (what the server sent back):**
  {"id": 5, "content": "Testing the trace", "created_at": "2026-12-01 19:15:54"}

The server terminal logged the same request: `POST /messages -> 201 (25ms)`.
Right after it, the browser sent `GET /messages -> 200` to reload the list.

## Code trace (from Claude)

File paths are relative to `message-wall/`. The line numbers match the code that was running.

### 1. Front end: the submit handler in `public/app.js`

The code that ran is the anonymous `async` function registered as the form's `submit` listener
(`public/app.js:51`). It isn't a named function.

| Line | What happened |
|---|---|
| 51 | Clicking **Post** fired the form's `submit` event, which ran this handler. |
| 52 | `event.preventDefault()` stopped the browser's default behaviour of reloading the page. |
| 53 | `input.value.trim()` read the text box, giving `"Testing the trace"`. |
| 54 | The text wasn't empty, so the handler kept going. |
| 56 | The Post button was disabled so the message couldn't be sent twice. |
| 58–62 | `fetch` sent the request (details below). |

**The request it sent** (`public/app.js:58-62`):

- Method: `POST` (line 59)
- URL: `${API_BASE}/messages` (line 58). `API_BASE` is `''` (line 8) because the page was loaded from
  `http://localhost:3000`, so the URL resolves to `http://localhost:3000/messages`.
- Header: `Content-Type: application/json` (line 60)
- Body: `JSON.stringify({ content })` (line 61), which gives `{"content":"Testing the trace"}`

### 2. Server: the route in `server.js`

Express passes every request through each `app.use` step in order before it reaches a route:

| Line | Step |
|---|---|
| 16 | `cors()` added CORS headers to the response. |
| 20–27 | The logger recorded the start time and attached a `finish` listener (line 22). |
| 30 | `express.json()` parsed the JSON body into `req.body = { content: "Testing the trace" }`. |
| 33 | `express.static` found no file named `messages` in `public/`, so it passed the request on. |

**The route that handled it:** `app.post('/messages', ...)` at `server.js:48`.

| Line | What happened |
|---|---|
| 49 | `const content = req.body?.content` gave `"Testing the trace"`. |
| 52–54 | Is it a non-empty string? Yes, so no `400` error. |
| 55–57 | Is it 280 characters or fewer (`MAX_LENGTH`, line 12)? Yes, so no `400` error. |
| 60 | Called `addMessage(content.trim())`, which is imported from `db.js` at line 8. |

### 3. Database: the SQL in `db.js`

`addMessage` (`db.js:29-32`) ran two prepared statements:

1. **INSERT** (`db.js:30`, using the statement defined on line 21):
   ```sql
   INSERT INTO messages (content) VALUES (?)
   ```
   with `?` = `'Testing the trace'`. SQLite filled in the other two columns using the table rules
   from `db.js:11-17`:
   - `id` = **5**, because of `INTEGER PRIMARY KEY AUTOINCREMENT` (line 13). Rows 1–4 already existed.
   - `created_at` = **2026-12-01 19:15:54**, because of `DEFAULT CURRENT_TIMESTAMP` (line 15).
     This is UTC, which is why it reads 19:15 and not 11:15 local time.

2. **SELECT** (`db.js:31`, using the statement defined on line 23):
   ```sql
   SELECT id, content, created_at FROM messages WHERE id = ?
   ```
   with `?` = `5` (`result.lastInsertRowid`). This read the new row back so the server could
   return it.

`addMessage` returned `{ id: 5, content: "Testing the trace", created_at: "2026-12-01 19:15:54" }`.

### 4. What was sent back: `server.js:61`

```js
res.status(201).json(saved);
```

- Status: **201 Created**
- Body: `{"id":5,"content":"Testing the trace","created_at":"2026-12-01 19:15:54"}`

When the response finished, the logger's `finish` listener (`server.js:22-25`) printed
`POST /messages -> 201 (25ms)`.

### 5. The follow-up GET request

Back in the submit handler in `public/app.js`:

| Line | What happened |
|---|---|
| 63 | `res.ok` was true (201 is in the 200–299 range), so no error was shown. |
| 67 | The text box was cleared. |
| 68 | Called `loadMessages()` (`public/app.js:40`). |
| 42 | `fetch('/messages')` sent `GET /messages` with no body. |

Server, `app.get('/messages', ...)` at `server.js:38`:

- Line 40 called `getAllMessages()`, `db.js:25-27`, which ran (statement defined at `db.js:22`):
  ```sql
  SELECT id, content, created_at FROM messages ORDER BY id DESC
  ```
- It sent back **200 OK** with a JSON array of all 5 rows, newest first.
  The terminal logged `GET /messages -> 200`.

Browser:

- `public/app.js:44`: `renderMessages(...)` (lines 16–38) rebuilt the wall with one sticky note per
  row, so "Testing the trace" appeared first.
- `public/app.js:31-33`: each note's UTC `created_at` was converted to local time for display.
- `public/app.js:72-73`: the Post button was re-enabled and the cursor went back into the text box.

## Check
