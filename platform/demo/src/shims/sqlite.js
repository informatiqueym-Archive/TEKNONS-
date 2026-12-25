// Browser stand-in for node:sqlite, backed by sql.js (SQLite compiled to WebAssembly).
// The demo calls setSqlJs() and setInitialBytes() before the app opens its database.
let SQL = null; let bytes = null; let last = null;
export const setSqlJs = (s) => { SQL = s; };
export const setInitialBytes = (b) => { bytes = b; };
export const currentDb = () => last;

const clean = (p) => p.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));
function bindArgs(p) {
  if (p.length === 1 && p[0] && typeof p[0] === 'object' && !(p[0] instanceof Uint8Array)) {
    const o = {}; for (const [k, v] of Object.entries(p[0])) o[/^[:@$]/.test(k) ? k : '$' + k] = v === undefined ? null : v; return o;
  }
  return clean(p);
}

export class DatabaseSync {
  constructor() { this.db = bytes ? new SQL.Database(bytes) : new SQL.Database(); bytes = null; last = this; }
  exec(sql) { this.db.exec(sql.replace(/PRAGMA journal_mode = WAL;/i, '')); }
  prepare(sql) {
    const db = this.db;
    const st = db.prepare(sql);
    const rows = (p, one) => {
      st.bind(bindArgs(p));
      const out = [];
      try { while (st.step()) { out.push(st.getAsObject()); if (one) break; } } finally { st.reset(); }
      return out;
    };
    return {
      get: (...p) => rows(p, true)[0],
      all: (...p) => rows(p, false),
      run: (...p) => {
        st.bind(bindArgs(p));
        try { st.step(); } finally { st.reset(); }
        const changes = db.getRowsModified();
        const r = db.exec('SELECT last_insert_rowid() AS id');
        return { changes, lastInsertRowid: r[0]?.values[0][0] ?? 0 };
      },
    };
  }
  close() { this.db.close(); }
  export() { return this.db.export(); }
}
