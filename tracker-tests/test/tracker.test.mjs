// Tests the tracker's own code, loaded from tracker/index.html.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTracker, plain } from '../load-tracker.mjs';

const T = '2026-11-01T10:00:00.000Z', ME = '11111111-1111-4111-8111-111111111111';
const full = { id: 'a1', num: 7, title: 'Essay', description: 'Draft', status: 'In Progress', priority: 'High', category: 'HIST 102', assignee: 'Me', reporter: 'You', tags: ['essay', 'draft'], due: '2026-12-20', dueTime: '09:30', estimate: 90, pinned: true, createdAt: T, updatedAt: T,
  checklist: [{ id: 'c1', text: 'Outline', done: true }], comments: [{ id: 'm1', text: 'Started', author: 'Me', at: T }], history: [{ id: 'h1', text: 'Created', at: T }], links: [] };

test('PT-AC6: a backup from before classes, due times, and history ids still loads', () => {
  const t = loadTracker(), p = plain(t.normalize({ id: 'old', num: 3, title: 'Old one', status: 'Open', tags: 'a, b', history: [{ text: 'Created', at: T }] }));
  assert.deepEqual([p.id, p.num, p.title, p.dueTime, p.category, p.tags], ['old', 3, 'Old one', '', '', ['a', 'b']]);
  assert.ok(p.history[0].id, 'history entries get an id, which the database needs');
});

test('PT-AC6: damaged values in an imported file become safe defaults', () => {
  const p = plain(loadTracker().normalize({ id: '<script>', title: '', status: 'Nonsense', priority: 9, due: '2026-02-30', attachments: [{ name: 'x', data: 'javascript:alert(1)' }] }));
  assert.deepEqual([p.title, p.status, p.priority, p.due, p.attachments], ['Untitled', 'Open', 'Medium', '', []]);
  assert.match(p.id, /^[\w-]+$/);
});

test('PT-AC6: imported problems with the same number are renumbered', () => {
  const t = loadTracker();
  t.db.problems = [{ id: 'a', num: 5 }, { id: 'b', num: 5 }, { id: 'c', num: null }].map(t.normalize);
  t.assignNums();
  assert.equal(new Set(t.db.problems.map(p => p.num)).size, 3);
});

test('PT-AC3: a problem is overdue after its due time, and finished ones never are', () => {
  const t = loadTracker(), pad = n => String(n).padStart(2, '0'), day = n => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  assert.equal(t.isOverdue({ due: day(-1), dueTime: '', status: 'Open' }), true);
  assert.equal(t.isOverdue({ due: day(0), dueTime: '', status: 'Open' }), false, 'no time means the whole day');
  assert.equal(t.isOverdue({ due: day(-1), dueTime: '09:00', status: 'Open' }), true);
  assert.equal(t.isOverdue({ due: day(-1), dueTime: '', status: 'Resolved' }), false);
});

test('PT-AC8: text typed by a person cannot run as code on the page', () => {
  const t = loadTracker(), html = t.md('<img src=x onerror=alert(1)> [x](javascript:alert(1)) **bold**');
  assert.ok(!html.includes('<img') && !html.includes('href="javascript:'));
  assert.ok(html.includes('<b>bold</b>'));
});

test('PT-AC7: a JSON backup never contains the Claude key or the sign-in session', () => {
  const t = loadTracker({ claudeKey: 'sk-ant-SECRET' });
  t.keepSession({ access_token: 'ACCESS-TOKEN', refresh_token: 'REFRESH-TOKEN', user: { id: ME, email: 'person@example.com' } });
  t.db.problems = [t.normalize(full)];
  t.exportJSON();
  const backup = t.downloads[0];
  assert.equal(JSON.parse(backup).problems[0].title, 'Essay');
  for (const secret of ['sk-ant-SECRET', 'ACCESS-TOKEN', 'REFRESH-TOKEN', 'person@example.com']) assert.ok(!backup.includes(secret), secret);
});

test('AD-AC6: the key in the page is the public one, and secret keys are recognized', () => {
  const t = loadTracker(), jwt = role => `x.${Buffer.from(JSON.stringify({ role })).toString('base64')}.y`;
  assert.equal(t.isSecretKey(t.SUPABASE_ANON_KEY), false);
  assert.equal(t.isSecretKey('sb_secret_abc'), true);
  assert.equal(t.isSecretKey(jwt('service_role')), true);
  assert.equal(t.isSecretKey(jwt('anon')), false);
});

test('AD-AC2: a problem is the same after being stored and loaded again', () => {
  const t = loadTracker();
  t.signInAs(ME);
  const before = t.normalize(full), row = t.problemRow(before);
  assert.equal(row.user_id, ME);
  const after = t.rowToProblem({ ...plain(row), due_time: '09:30:00' }, { checklist: before.checklist, comments: before.comments, history: before.history });
  assert.deepEqual(plain(after), plain(before));
});

test('AD-AC8: only what changed is sent, and a failed change is sent again', async () => {
  const sent = []; let online = true;
  const t = loadTracker({ fetch: async (url, o) => { if (!online) throw new TypeError('offline'); sent.push([o.method, new URL(url).pathname.split('/').pop()]); return new Response('[{"revision":"x"}]'); } });
  t.signInAs(ME);
  t.keepSession({ access_token: 'a', refresh_token: 'r', expires_in: 3600, user: { id: ME } });
  t.db.problems = [t.normalize(full), t.normalize({ ...full, id: 'a2', num: 8 })];
  await t.sendChanges();
  const tables = () => sent.filter(s => s[0] === 'POST').map(s => s[1]);
  assert.ok(tables().includes('problems') && tables().includes('comments'));
  sent.length = 0;
  await t.sendChanges();
  assert.deepEqual(sent, [], 'nothing changed, so nothing is sent');
  t.db.problems[0].checklist[0].done = false;
  online = false;
  await assert.rejects(t.sendChanges());
  online = true;
  await t.sendChanges();
  assert.deepEqual(tables(), ['checklist_items'], 'one ticked item sends one table, not the whole problem');
});
