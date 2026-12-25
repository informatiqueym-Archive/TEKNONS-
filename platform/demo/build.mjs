// Builds the browser demo of Teknons POS into dist/.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';

const POS = path.resolve('../pos');
const out = path.resolve('dist');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);

// 1. Seed the demo shop with the real seed script, then pack the database.
const seedDir = fs.mkdtempSync('/tmp/seed-');
execFileSync('node', ['--no-warnings', process.env.SEED || 'scripts/seed-electronics.mjs'], { cwd: POS, env: { ...process.env, MODULES: 'shop', DATA_DIR: seedDir }, stdio: 'inherit' });
if (process.env.CUSTOMIZE) execFileSync('node', ['--no-warnings', process.env.CUSTOMIZE, path.join(seedDir, 'teknons.db')], { stdio: 'inherit' });
const db = new DatabaseSync(path.join(seedDir, 'teknons.db'));
db.exec("DELETE FROM sessions; DELETE FROM idempotency; PRAGMA wal_checkpoint(TRUNCATE);");
const packed = path.join(seedDir, 'packed.db');
db.exec(`VACUUM INTO '${packed}'`); db.close();
const pk = new DatabaseSync(packed); pk.exec('PRAGMA journal_mode = DELETE'); pk.close();
// Shipped as a script (base64 of the gzipped database), so the page needs no archive file.
fs.writeFileSync(path.join(out, 'demo-data.js'), `// Demo shop database (SQLite, gzip, base64). Rebuilt by build.mjs.\nwindow.TK_DEMO_DB = "${zlib.gzipSync(fs.readFileSync(packed), { level: 9 }).toString('base64')}";\n`);
const seedDay = new Date().toISOString().slice(0, 10);

// 2. Bundle the app with the browser stand-ins for Node.
const shim = (f) => path.resolve('src/shims', f);
await esbuild.build({
  entryPoints: ['src/demo-boot.js'], bundle: true, format: 'iife', target: 'es2022', outfile: path.join(out, 'demo.js'),
  alias: { 'node:sqlite': shim('sqlite.js'), 'node:crypto': shim('crypto.js'), 'node:fs': shim('empty.js'), 'node:path': shim('empty.js'), 'node:http': shim('empty.js'), 'node:url': shim('empty.js'), 'node:zlib': shim('empty.js'), fs: shim('empty.js'), path: shim('empty.js'), crypto: shim('crypto.js') },
  inject: [shim('globals.js')],
  define: { 'process.env': JSON.stringify({ MODULES: 'shop', MOMO_MODE: 'simulation' }), __SEED_DAY__: JSON.stringify(seedDay), 'import.meta.url': '"file:///app/app.js"' },
  logLevel: 'warning', legalComments: 'none', charset: 'utf8',
});
let js = fs.readFileSync(path.join(out, 'demo.js'), 'utf8').replaceAll('"/icon.svg"', '"icon.svg"');
// The shared sign-in screen speaks of accounting: say what this product is.
for (const [a, b] of [['"Comptabilité et facturation", "Accounting & invoicing"', '"Caisse, stock et fidélité", "Till, stock and loyalty"'],
  ['Accédez à votre comptabilité depuis votre téléphone ou votre ordinateur.', 'Gérez votre boutique depuis votre téléphone ou votre ordinateur.']]) {
  if (!js.includes(a)) throw new Error('text not found: ' + a);
  js = js.replaceAll(a, b);
}
fs.writeFileSync(path.join(out, 'demo.js'), js);

// 3. Static files.
fs.copyFileSync('node_modules/sql.js/dist/sql-wasm-browser.wasm', path.join(out, 'sql-wasm.wasm'));
fs.copyFileSync(path.join(POS, 'public/css/app.css'), path.join(out, 'app.css'));
fs.copyFileSync(path.join(POS, 'public/icon.svg'), path.join(out, 'icon.svg'));
fs.copyFileSync('src/index.html', path.join(out, 'index.html'));
fs.copyFileSync('src/demo.css', path.join(out, 'demo.css'));
for (const f of fs.readdirSync(out)) console.log(f.padEnd(16), (fs.statSync(path.join(out, f)).size / 1024).toFixed(0), 'KB');
