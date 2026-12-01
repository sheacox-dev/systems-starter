// BROWSER LAYER (JavaScript)
// Runs inside the user's browser. It talks to the server over HTTP:
//   GET  /messages  -> load all saved messages
//   POST /messages  -> save a new message

// Same origin as the page by default. If you open index.html straight from disk,
// fall back to the local server (this is the case CORS makes possible).
const API_BASE = location.protocol === 'file:' ? 'http://localhost:3000' : '';

const form = document.getElementById('message-form');
const input = document.getElementById('message-input');
const wall = document.getElementById('wall');
const statusEl = document.getElementById('status');
const button = form.querySelector('button');

function renderMessages(messages) {
  wall.innerHTML = '';
  if (messages.length === 0) {
    wall.innerHTML = '<p class="empty">No messages yet. Be the first!</p>';
    return;
  }
  for (const msg of messages) {
    const note = document.createElement('article');
    note.className = 'note';

    const text = document.createElement('p');
    text.textContent = msg.content; // textContent (not innerHTML) so user text can't inject HTML

    const time = document.createElement('time');
    // SQLite stores created_at in UTC as "YYYY-MM-DD HH:MM:SS"; add "Z" so the browser reads it as UTC.
    const when = new Date(msg.created_at.replace(' ', 'T') + 'Z');
    time.dateTime = when.toISOString();
    time.textContent = when.toLocaleString();

    note.append(text, time);
    wall.append(note);
  }
}

async function loadMessages() {
  try {
    const res = await fetch(`${API_BASE}/messages`);
    if (!res.ok) throw new Error(`Server responded ${res.status}`);
    renderMessages(await res.json());
    statusEl.textContent = '';
  } catch (err) {
    statusEl.textContent = `Could not load messages: ${err.message}`;
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault(); // stop the browser from reloading the page
  const content = input.value.trim();
  if (!content) return;

  button.disabled = true;
  try {
    const res = await fetch(`${API_BASE}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `Server responded ${res.status}`);
    }
    input.value = '';
    await loadMessages();
  } catch (err) {
    statusEl.textContent = `Could not post message: ${err.message}`;
  } finally {
    button.disabled = false;
    input.focus();
  }
});

loadMessages();
