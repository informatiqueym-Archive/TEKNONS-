// Runs the real Teknons platform code inside the browser: the same routes,
// rules and accounting as the server, on a SQLite database in WebAssembly.
import initSqlJs from 'sql.js/dist/sql-wasm-browser.js';
import { setSqlJs, setInitialBytes, currentDb } from './shims/sqlite.js';
import { openDb } from '../../pos/core/db.js';
import { migrateCore } from '../../pos/core/schema.js';
import { createRouter, parseCookies } from '../../pos/core/http.js';
import { authenticator } from '../../pos/core/auth.js';
import { registerCoreRoutes } from '../../pos/core/routes.js';
import { createEventBus } from '../../pos/core/events.js';
import { createMobileMoney } from '../../pos/core/payments/mobile-money.js';
import { loadModules } from '../../pos/modules/index.js';
import { HttpError } from '../../pos/core/errors.js';

const SAVE_DB = 'teknons-demo';
const env = { MODULES: 'shop', MOMO_MODE: 'simulation' };

// ---- saved copy of the demo in this browser (IndexedDB) ----
function idb() {
  return new Promise((ok, ko) => { const r = indexedDB.open(SAVE_DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
}
async function kv(op, key, val) {
  try {
    const db = await idb();
    return await new Promise((ok, ko) => {
      const t = db.transaction('kv', op === 'get' ? 'readonly' : 'readwrite'); const s = t.objectStore('kv');
      const r = op === 'get' ? s.get(key) : op === 'del' ? s.delete(key) : s.put(val, key);
      r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
    });
  } catch { return undefined; }
}
export const resetSaved = () => Promise.all([kv('del', 'db'), kv('del', 'jar')]);

async function gunzip(buf) {
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

// Moves every date of the sample data forward so the last day of sales is today.
function shiftDates(db, seedDay) {
  const t = new Date(); const todayStr = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const days = Math.round((Date.parse(todayStr) - Date.parse(seedDay)) / 864e5);
  if (!days) return;
  const n = `'${days >= 0 ? '+' : ''}${days} days'`;
  const tables = db.all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('_migrations','sessions','idempotency')");
  db.tx(() => {
    for (const { name } of tables) {
      for (const c of db.all(`PRAGMA table_info("${name}")`)) {
        if (!/TEXT|^$/i.test(c.type || '')) continue;
        const col = `"${c.name}"`;
        db.exec(`UPDATE "${name}" SET ${col} = CASE
          WHEN ${col} GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]' THEN date(${col}, ${n})
          WHEN ${col} GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]T[0-2][0-9]:[0-5][0-9]:[0-5][0-9]*Z' THEN strftime('%Y-%m-%dT%H:%M:%fZ', ${col}, ${n})
          ELSE ${col} END
          WHERE ${col} GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]*'`);
      }
    }
  });
}

export async function startServer({ wasmUrl, seedDay, onProgress = () => {} }) {
  onProgress(5);
  const [SQL, saved] = await Promise.all([initSqlJs({ locateFile: () => wasmUrl }), kv('get', 'db')]);
  onProgress(40);
  setSqlJs(SQL);
  let fresh = false;
  const dataKey = seedDay + ':' + window.TK_DEMO_DB.length + ':' + window.TK_DEMO_DB.slice(-40);
  if (saved && saved.seedDay === dataKey) setInitialBytes(saved.bytes);
  else {
    const b64 = window.TK_DEMO_DB; const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    setInitialBytes(await gunzip(raw));
    fresh = true;
  }
  onProgress(75);
  const db = openDb(':memory:');
  if (fresh) shiftDates(db, seedDay);
  migrateCore(db);
  const modules = loadModules(env.MODULES);
  for (const m of modules) m.migrate(db);
  const bus = createEventBus();
  const momo = createMobileMoney(env, () => Promise.reject(new Error('offline demo')));
  const router = createRouter();
  registerCoreRoutes(router, { db, bus, modules, env });
  for (const m of modules) m.routes(router, { db, bus, momo, env });
  const authenticate = authenticator(db);
  for (const m of modules) m.jobs?.({ db, bus, momo });
  onProgress(95);

  // cookies of this tab (the session), kept across reloads
  const jar = (await kv('get', 'jar')) || {};
  let saveTimer = null;
  const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { kv('put', 'db', { seedDay: dataKey, bytes: currentDb().export() }); kv('put', 'jar', jar); }, 800); };
  if (fresh) save();

  /** Handles one request the way core/http.js does on the server. */
  async function handle(method, href, { headers = {}, body, stream } = {}) {
    const url = new URL(href, 'http://demo.teknons.local');
    const out = { status: 200, headers: {}, chunks: [] };
    const listeners = {};
    const res = {
      headersSent: false, writableEnded: false,
      setHeader(k, v) { out.headers[k] = v; },
      writeHead(s, h = {}) { out.status = s; Object.assign(out.headers, h); this.headersSent = true; },
      write(c) { if (stream) stream(String(c)); else out.chunks.push(c); return true; },
      end(c) { if (c != null) out.chunks.push(c); this.writableEnded = true; },
      on(ev, fn) { (listeners[ev] ||= []).push(fn); },
    };
    const reqHeaders = { host: 'demo.teknons.local', 'x-forwarded-proto': 'https', cookie: Object.entries(jar).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('; '), ...headers };
    const ctx = {
      req: { method, headers: reqHeaders, url: url.pathname + url.search }, res, db, url,
      query: Object.fromEntries(url.searchParams), params: {}, body: {}, cookies: parseCookies(reqHeaders.cookie),
      json(data, status = 200, h = {}) { if (res.headersSent) return; res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...h }); res.end(JSON.stringify(data)); },
      send(b, type = 'text/html; charset=utf-8', status = 200, h = {}) { if (res.headersSent) return; res.writeHead(status, { 'Content-Type': type, ...h }); res.end(b); },
    };
    try {
      const m = router.match(method, url.pathname);
      if (!m) throw new HttpError(404, 'not_found', 'Route inconnue');
      ctx.params = m.params;
      if (method !== 'GET' && body) { try { ctx.body = JSON.parse(body); } catch { throw new HttpError(400, 'bad_json', 'JSON invalide'); } }
      await authenticate(ctx);
      const key = reqHeaders['idempotency-key'];
      if (key && method !== 'GET' && ctx.user) {
        const prev = db.get('SELECT status, response FROM idempotency WHERE key = ? AND company_id = ?', key, ctx.user.company_id);
        if (prev) ctx.json(JSON.parse(prev.response), prev.status);
        else {
          const orig = ctx.json;
          ctx.json = (data, status = 200, h) => { if (status < 500) { try { db.run('INSERT OR IGNORE INTO idempotency (key, company_id, status, response, at) VALUES (?,?,?,?,?)', key, ctx.user.company_id, status, JSON.stringify(data), new Date().toISOString()); } catch {} } orig(data, status, h); };
        }
      }
      if (!res.headersSent) {
        for (const h of m.handlers) {
          const r = await h(ctx);
          if (res.headersSent || res.writableEnded) break;
          if (r !== undefined) { ctx.json(r); break; }
        }
        if (!res.headersSent) ctx.json({ ok: true });
      }
    } catch (e) {
      if (e instanceof HttpError) ctx.json({ error: e.code, message: e.message, details: e.details }, e.status);
      else if (/UNIQUE/.test(e?.message || '')) ctx.json({ error: 'duplicate', message: 'Cet élément existe déjà' }, 409);
      else { console.error(e); ctx.json({ error: 'server', message: 'Erreur interne' }, 500); }
    }
    const sc = out.headers['Set-Cookie'];
    if (sc) { const [pair] = String(sc).split(';'); const i = pair.indexOf('='); const k = pair.slice(0, i), v = decodeURIComponent(pair.slice(i + 1)); if (!v || /Max-Age=0/.test(sc)) delete jar[k]; else jar[k] = v; }
    if (method !== 'GET' || sc) save();
    return { status: out.status, headers: out.headers, body: out.chunks.length === 1 ? out.chunks[0] : out.chunks.join(''), close: () => (listeners.close || []).forEach((f) => f()) };
  }
  return { handle, db };
}
