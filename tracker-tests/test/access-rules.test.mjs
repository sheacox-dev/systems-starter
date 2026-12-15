// Runs the real SQL from supabase/migrations on a real Postgres engine (PGlite), then tries to break the rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const DIR = new URL('../../supabase/migrations/', import.meta.url);
const pg = new PGlite();
// The parts of Supabase the migrations rely on: its two roles, auth.users, auth.uid(), and its habit of granting access to new tables.
await pg.exec(`create role anon nologin; create role authenticated nologin;
  create schema auth; grant usage on schema auth, public to anon, authenticated;
  create table auth.users (id uuid primary key); insert into auth.users values ('${A}'), ('${B}');
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  alter default privileges in schema public grant all on tables to anon, authenticated;`);
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.sql')).sort()) await pg.exec(fs.readFileSync(new URL(f, DIR), 'utf8'));

// Runs sql as a signed-in person, or as a signed-out visitor when user is null. Gives { rows, changed } or { refused: code }.
const as = (user, sql) => pg.transaction(async tx => {
  await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}; set local test.uid = '${user || ''}'`);
  const r = await tx.query(sql);
  return { rows: r.rows, changed: r.affectedRows };
}).catch(e => ({ refused: e.code }));
const NOT_ALLOWED = '42501', NO_SUCH_PARENT = '23503';

const insertFor = {
  problems: u => `insert into problems (user_id, id, num, title) values ('${u}', 'p1', 1, 'One'), ('${u}', 'p2', 2, 'Two')`,
  checklist_items: u => `insert into checklist_items (user_id, problem_id, id, position, text) values ('${u}', 'p1', 'x', 0, 'Step')`,
  comments: u => `insert into comments (user_id, problem_id, id, position, text) values ('${u}', 'p1', 'x', 0, 'Hi')`,
  history_entries: u => `insert into history_entries (user_id, problem_id, id, position, text) values ('${u}', 'p1', 'x', 0, 'Created')`,
  time_entries: u => `insert into time_entries (user_id, problem_id, id, position, minutes) values ('${u}', 'p1', 'x', 0, 5)`,
  attachments: u => `insert into attachments (user_id, problem_id, id, position, name, data) values ('${u}', 'p1', 'x', 0, 'a.txt', 'data:,hi')`,
  problem_links: u => `insert into problem_links (user_id, problem_id, target_id, type, position) values ('${u}', 'p1', 'p2', 'blocks', 0)`,
  saved_views: u => `insert into saved_views (user_id, id, position, name) values ('${u}', 'v', 0, 'Mine')`,
  user_settings: u => `insert into user_settings (user_id) values ('${u}')`
};
const tables = Object.keys(insertFor);

test('AD-AC5: every table has Row Level Security turned on', async () => {
  const { rows } = await pg.query(`select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'`);
  assert.deepEqual(rows.map(r => r.relname).sort(), [...tables].sort(), 'a table was added or removed: update this test');
  assert.deepEqual(rows.filter(r => !r.relrowsecurity), []);
});

for (const t of tables) {
  test(`AD-AC3, AD-AC4: ${t} rows belong to one person`, async () => {
    assert.equal((await as(B, insertFor[t](A))).refused, NOT_ALLOWED, 'B cannot add a row in A\'s name');
    assert.equal((await as(A, insertFor[t](A))).refused, undefined, 'A can add their own row');
    assert.ok((await as(A, `select * from ${t}`)).rows.length > 0, 'A sees it');
    assert.equal((await as(B, `select * from ${t}`)).rows.length, 0, 'B sees nothing');
    assert.equal((await as(B, `update ${t} set user_id = user_id`)).changed, 0, 'B changes nothing');
    assert.equal((await as(B, `delete from ${t}`)).changed, 0, 'B deletes nothing');
    assert.equal((await as(A, `update ${t} set user_id = '${B}'`)).refused, NOT_ALLOWED, 'A cannot give a row to B');
    for (const sql of [`select * from ${t}`, insertFor[t](A), `delete from ${t}`]) assert.equal((await as(null, sql)).refused, NOT_ALLOWED, `signed out: ${sql}`);
  });
}

test('AD-AC3: a comment cannot be attached to someone else\'s problem', async () => {
  const sql = `insert into comments (user_id, problem_id, id, position, text) values ('${B}', 'p1', 'z', 0, 'Hi')`;
  assert.equal((await as(B, sql)).refused, NO_SUCH_PARENT);
});

test('AD-AC7: two people can import the same backup', async () => {
  assert.equal((await as(B, insertFor.problems(B))).refused, undefined);
  assert.equal((await as(B, 'select * from problems')).rows.length, 2);
  assert.equal((await as(A, 'select * from problems')).rows.length, 2);
});
