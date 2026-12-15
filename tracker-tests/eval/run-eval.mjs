// Runs every case in cases.json through the tracker's real duplicate check, calling Claude, and records the results.
// Usage, from tracker-tests/:  npm run eval            (add  -- --only 2,7  to try a few cases without recording)
// Needs ANTHROPIC_API_KEY in app/.env.local. Each run costs a few cents.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { loadTracker } from '../load-tracker.mjs';
import { grade } from './grade.mjs';

const here = p => new URL(p, import.meta.url);
const RESULTS = here('../../specs/duplicate-check-eval-results.md');
const PRICE = { 'claude-sonnet-5-5': [2, 10] }; // dollars per million tokens in / out

try { process.loadEnvFile(here('../../app/.env.local')); } catch { /* the key may already be set in the terminal */ }
const key = process.env.ANTHROPIC_API_KEY?.trim();
if (!key) {
  console.error('No API key found. Open app/.env.local, put your key after ANTHROPIC_API_KEY= and save.');
  process.exit(1);
}

const { existing: shared, cases } = JSON.parse(fs.readFileSync(here('./cases.json'), 'utf8'));
const arg = process.argv.indexOf('--only');
const only = arg > 0 ? new Set(process.argv[arg + 1].split(',').map(Number)) : null;

// Reads the reply to see what the API reported. The app itself hides failures by answering "no duplicates".
function readStream(text) {
  const out = { model: '', stop: null, input: 0, output: 0 };
  for (const line of text.split('\n')) {
    if (!line.startsWith('data:')) continue;
    const ev = JSON.parse(line.slice(5));
    if (ev.type === 'message_start') { out.model = ev.message.model; out.input = ev.message.usage.input_tokens; }
    if (ev.type === 'message_delta') { out.stop = ev.delta.stop_reason; out.output = ev.usage?.output_tokens ?? out.output; }
    if (ev.type === 'error') out.error = ev.error?.message || 'stream error';
  }
  return out;
}

async function runCase(c) {
  let call = null, copy = null;
  const tracker = loadTracker({
    claudeKey: key,
    fetch: async (url, opts) => {
      const res = await fetch(url, opts);
      call = { status: res.status };
      copy = res.clone().text();
      copy.catch(() => {});
      return res;
    }
  });
  tracker.db.problems = (c.existing || shared).map(p => tracker.normalize({ ...p, id: `p${p.num}` }));
  const began = Date.now();
  const got = (await tracker.findDuplicates({ title: c.title, description: c.description })).map(p => p.num);
  const row = { ...c, got, seconds: (Date.now() - began) / 1000 };
  if (!call) return { ...row, error: 'could not reach Claude' };
  let text; try { text = await copy; } catch { return { ...row, error: 'timed out (the app waits 20 seconds)' }; }
  if (call.status !== 200) {
    let msg = ''; try { msg = JSON.parse(text).error.message; } catch { /* not JSON */ }
    return { ...row, error: `API error ${call.status}: ${msg}`.slice(0, 160), fatal: [400, 401, 403].includes(call.status) };
  }
  const reply = readStream(text);
  if (reply.error || reply.stop !== 'end_turn') return { ...row, ...reply, error: reply.error || `stopped early: ${reply.stop}` };
  return { ...row, ...reply, pass: grade(c.expect, got) };
}

const rows = [];
for (const c of cases.filter(x => !only || only.has(x.id))) {
  let r = await runCase(c);
  if (r.error && !r.fatal) { await new Promise(f => setTimeout(f, 5000)); r = await runCase(c); } // one retry for a busy server
  rows.push(r);
  console.log(`${r.error ? 'ERROR' : r.pass ? 'pass ' : 'FAIL '}  ${String(r.id).padStart(2)}  ${r.kind}: expected [${r.expect}], got [${r.got}]${r.error ? `  (${r.error})` : ''}`);
  if (r.fatal) { console.error('\nStopped: the API refused the request. Nothing was recorded.'); process.exit(1); }
}

const scored = rows.filter(r => !r.error), passed = scored.filter(r => r.pass), errors = rows.length - scored.length;
const sum = k => scored.reduce((n, r) => n + r[k], 0), models = [...new Set(scored.map(r => r.model))];
const [pin, pout] = PRICE[loadTracker().CLAUDE_MODEL] || [0, 0], cost = (sum('input') * pin + sum('output') * pout) / 1e6;
const missed = scored.filter(r => r.expect.some(n => !r.got.includes(n))).length, extra = scored.filter(r => r.got.some(n => !r.expect.includes(n))).length;
console.log(`\nScore: ${passed.length}/${scored.length}${errors ? `, ${errors} not scored because of errors` : ''}. Cost about $${cost.toFixed(3)}.`);
if (only) { console.log('Not recorded, because --only was used.'); process.exit(0); }

let commit = 'unknown'; try { commit = execFileSync('git', ['log', '-1', '--format=%h', '--', 'tracker/index.html'], { cwd: here('../../'), encoding: 'utf8' }).trim(); } catch { /* not in git */ }
const when = new Date(), pad = n => String(n).padStart(2, '0');
const cell = s => String(s).replace(/\|/g, '\\|'), list = a => a.length ? a.map(n => `#${n}`).join(', ') : 'none';
const section = `
## ${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())} ${pad(when.getHours())}:${pad(when.getMinutes())}

- **Score: ${passed.length}/${scored.length}**${errors ? ` (${errors} more not scored because of errors)` : ''}
- Missed a duplicate: ${missed}. Suggested a wrong one: ${extra}.
- Model: ${models.join(', ') || 'none'}. App version: \`${commit}\`
- Average per check: ${scored.length ? Math.round(sum('input') / scored.length) : 0} tokens in, ${scored.length ? Math.round(sum('output') / scored.length) : 0} out, ${scored.length ? (sum('seconds') / scored.length).toFixed(1) : 0} seconds
- Cost of the run: about $${cost.toFixed(3)}

| Case | Kind | New problem | Expected | Got | Result |
|---|---|---|---|---|---|
${rows.map(r => `| ${r.id} | ${cell(r.kind)} | ${cell(r.title)} | ${list(r.expect)} | ${list(r.got)} | ${r.error ? `Error: ${cell(r.error)}` : r.pass ? 'Pass' : '**Fail**'} |`).join('\n')}
`;
if (!fs.existsSync(RESULTS)) fs.writeFileSync(RESULTS, '# Duplicate check: evaluation results\n\nOne section per `npm run eval`, oldest first. The cases are in `tracker-tests/eval/cases.json`, and the rules for\npassing are in [duplicate-check.md](duplicate-check.md).\n');
fs.appendFileSync(RESULTS, section);
console.log('Recorded in specs/duplicate-check-eval-results.md');
