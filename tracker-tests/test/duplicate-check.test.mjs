// Tests the code around the duplicate check with a pretend Claude, so these are free and need no key.
// How good Claude's answers are is measured separately: npm run eval.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadTracker, plain } from '../load-tracker.mjs';
import { grade } from '../eval/grade.mjs';

const reply = (text, stop = 'end_turn') => new Response([
  { type: 'content_block_delta', delta: { type: 'text_delta', text } }, { type: 'message_delta', delta: { stop_reason: stop } }
].map(e => `data: ${JSON.stringify(e)}\n\n`).join(''));

// Runs the check against three active problems, a finished one, an archived one, and one in the trash.
async function check(answer, { claudeKey = 'sk-ant-TEST', off = false } = {}) {
  const calls = [];
  const t = loadTracker({ claudeKey, fetch: async (url, o) => { calls.push(o); return answer(); } });
  t.db.problems = [{ num: 1 }, { num: 2 }, { num: 3 }, { num: 4, status: 'Resolved' }, { num: 5, archived: true }, { num: 6, deletedAt: new Date().toISOString() }, { num: 7 }]
    .map(p => t.normalize({ id: `p${p.num}`, title: `Title ${p.num}`, description: `Private note ${p.num}`, ...p }));
  if (off) t.prefs.aiDupCheck = false;
  return { nums: plain((await t.findDuplicates({ title: 'New', description: 'Details' })).map(p => p.num)), calls };
}

test('DC-AC1: likely duplicates come back in the order Claude gave', async () => {
  assert.deepEqual((await check(() => reply('{"duplicates":[3,1]}'))).nums, [3, 1]);
});
test('DC-AC2: at most 3 are suggested', async () => {
  assert.deepEqual((await check(() => reply('{"duplicates":[1,2,3,7]}'))).nums, [1, 2, 3]);
});
test('DC-AC3: made-up numbers and problems that are not active are ignored', async () => {
  assert.deepEqual((await check(() => reply('{"duplicates":[99,4,5,6,2,2]}'))).nums, [2]);
});
test('DC-AC4: when Claude fails, the problem can still be created', async () => {
  for (const [name, answer] of Object.entries({
    'server error': () => new Response('{}', { status: 500 }), 'rejected key': () => new Response('{}', { status: 401 }), 'no internet': () => { throw new TypeError('offline'); },
    'not JSON': () => reply('Sure! Number 1.'), 'wrong shape': () => reply('{"duplicates":"1"}'), refusal: () => reply('', 'refusal')
  })) assert.deepEqual((await check(answer)).nums, [], name);
});
test('DC-AC5: nothing is sent without a key, or when the check is turned off', async () => {
  const boom = () => { throw new Error('should not be called'); };
  assert.equal((await check(boom, { claudeKey: '' })).calls.length, 0);
  assert.equal((await check(boom, { off: true })).calls.length, 0);
});
test('DC-AC6: Claude gets the new problem and the titles of active ones, and nothing else', async () => {
  const { calls: [call] } = await check(() => reply('{"duplicates":[]}')), body = JSON.parse(call.body);
  assert.deepEqual(JSON.parse(body.messages[0].content), {
    new_problem: { title: 'New', description: 'Details' }, existing_problems: [1, 2, 3, 7].map(n => ({ number: n, title: `Title ${n}` }))
  });
  assert.ok(!call.body.includes('sk-ant-TEST'));
  assert.equal(call.headers['x-api-key'], 'sk-ant-TEST');
});

test('The evaluation cases are usable, and the grading tells right from wrong', () => {
  const { existing, cases } = JSON.parse(fs.readFileSync(new URL('../eval/cases.json', import.meta.url), 'utf8'));
  assert.ok(cases.length >= 10);
  assert.equal(new Set(cases.map(c => c.id)).size, cases.length);
  for (const c of cases) for (const n of c.expect) assert.ok((c.existing || existing).some(p => p.num === n && p.status !== 'Resolved'), `case ${c.id} expects a problem that is not there`);
  assert.equal(cases.filter(c => grade(c.expect, c.expect)).length, cases.length, 'right answers pass');
  const none = cases.filter(c => grade(c.expect, [])).length;
  assert.ok(none < cases.length * .7, `always answering "none" should score badly, got ${none}/${cases.length}`);
  assert.ok(!grade([1, 3], [1]) && !grade([1], [1, 2]) && grade([1, 3], [3, 1]));
});
