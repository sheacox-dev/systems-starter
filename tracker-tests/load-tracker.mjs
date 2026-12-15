// Loads the real code from tracker/index.html so tests and the evaluation run what the app runs, not a copy.
// The page normally starts itself by calling init(). Here that call is swapped for one that hands back its functions.
import fs from 'node:fs';
import vm from 'node:vm';

export const HTML_PATH = new URL('../tracker/index.html', import.meta.url);
const EXPORTS = ['normalize', 'assignNums', 'isOverdue', 'parseTime', 'esc', 'md', 'exportJSON', 'toCSV', 'csvToProblems', 'problemRow', 'rowToProblem', 'rowsOf', 'sendChanges', 'findDuplicates', 'isSecretKey', 'keepSession', 'SUPABASE_ANON_KEY', 'CLAUDE_MODEL', 'DUP_SYSTEM', 'emptyDB'];

/** fetch: stands in for the network. claudeKey: what the app would read from browser storage. */
export function loadTracker({ fetch = () => { throw new Error('unexpected network call'); }, claudeKey = '' } = {}) {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const script = html.split('<script>')[1].split('</script>')[0];
  const start = '\n  init();\n})();';
  if (!script.includes(start)) throw new Error('tracker/index.html no longer ends with init(); update load-tracker.mjs');

  const store = new Map(claudeKey ? [['problemTracker.claudeKey.v1', claudeKey]] : []);
  const downloads = [];
  // Just enough of a web page for the code under test. Every element is the same harmless stand-in.
  const element = () => ({ open: true, style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, contains: () => false }, append() {}, appendChild() {}, remove() {}, click() {}, querySelector: () => null, querySelectorAll: () => [] });
  const context = vm.createContext({
    fetch, AbortController, AbortSignal, TextDecoder, TextEncoder, URLSearchParams, setTimeout, clearTimeout, setInterval() {}, console, crypto, atob,
    navigator: { platform: 'test' }, location: { hash: '', protocol: 'https:' }, history: {}, window: { addEventListener() {} },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    document: { querySelector: element, querySelectorAll: () => [], createElement: element, body: element(), documentElement: element(), addEventListener() {} },
    Blob: class { constructor(parts) { downloads.push(parts.join('')); } },
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL() {} }
  });
  vm.runInContext(script.replace(start, () => `
  globalThis.tracker = { ${EXPORTS.join(', ')},
    get db() { return db; }, set db(v) { db = v; }, get prefs() { return prefs; }, signInAs(id) { me = id; } };
})();`), context);
  return Object.assign(context.tracker, { downloads, store });
}

/** Copies a value out of the page's world, so assert.deepEqual compares only the contents. */
export const plain = v => JSON.parse(JSON.stringify(v));
