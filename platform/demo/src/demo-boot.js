// Starts the Teknons POS demo in the browser: no server, no install.
// The real app code runs unchanged; this file connects it to the in-browser server.
import { startServer, resetSaved } from './demo-server.js';

const ROUTES = /^\/(api|print|pay|r)(\/|$)/;
const bar = document.getElementById('load-bar');
const loading = document.getElementById('loading');
const isDisplay = /[#&?]embed=display/.test(location.href) || location.hash.startsWith('#/display');

function demoToast(msg) {
  const t = document.createElement('div'); t.className = 'demo-toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 4200);
}

// Printed documents (receipts, Z reports, labels) open in a panel inside the page.
function showDoc(html) {
  const wrap = document.createElement('dialog'); wrap.className = 'demo-doc';
  wrap.innerHTML = `<div class="demo-doc-box"><div class="demo-doc-top"><b>Aperçu avant impression</b><button type="button">Fermer</button></div><iframe title="Document"></iframe><p>Dans la version installée, ce document part directement sur l'imprimante de tickets 80 mm.</p></div>`;
  wrap.querySelector('iframe').srcdoc = String(html).replace(/<script>[^<]*print\(\)[^<]*<\/script>/g, '') + '<style>.noprint{display:none!important}</style>';
  const close = () => { wrap.close(); wrap.remove(); };
  wrap.querySelector('button').onclick = close;
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  wrap.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  document.body.appendChild(wrap); wrap.showModal();
}

// The customer-facing screen, shown as a second screen inside the page.
function showDisplay(hash) {
  document.querySelector('.demo-cd')?.remove();
  const p = document.createElement('div'); p.className = 'demo-cd';
  p.innerHTML = `<div class="demo-cd-top"><b>Écran client</b><span><button type="button" data-big>Agrandir</button><button type="button" data-x>Fermer</button></span></div><div class="demo-cd-frame"><iframe title="Écran client"></iframe></div>`;
  p.querySelector('iframe').src = location.pathname + '?embed=display' + hash;
  p.querySelector('[data-x]').onclick = () => p.remove();
  p.querySelector('[data-big]').onclick = (e) => { p.classList.toggle('big'); e.target.textContent = p.classList.contains('big') ? 'Réduire' : 'Agrandir'; };
  document.body.appendChild(p);
  const fr = p.querySelector('.demo-cd-frame'), ifr = p.querySelector('iframe');
  const fit = () => { const k = Math.min(fr.clientWidth / 1024, (fr.clientHeight || 640) / 640); ifr.style.transform = `scale(${k})`; ifr.style.left = `${(fr.clientWidth - 1024 * k) / 2}px`; };
  const obs = new ResizeObserver(fit); obs.observe(fr);
}

async function openPath(href) {
  const u = new URL(href, 'http://x');
  if (u.pathname.startsWith('/api/')) { demoToast('Export Excel : disponible dans la version installée sur votre ordinateur.'); return; }
  const r = await server.handle('GET', u.pathname + u.search);
  if (/html/.test(r.headers['Content-Type'] || '')) showDoc(r.body);
  else demoToast('Ce fichier se télécharge dans la version installée.');
}

let server;
async function main() {
  try {
    server = await startServer({ wasmUrl: 'sql-wasm.wasm', seedDay: __SEED_DAY__, onProgress: (p) => { if (bar) bar.style.width = p + '%'; } });
  } catch (e) {
    console.error(e);
    loading.innerHTML = `<p>La démo n'a pas pu démarrer sur ce navigateur. Ouvrez le lien dans Chrome ou Safari à jour.</p>`;
    return;
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const href = typeof input === 'string' ? input : input.url;
    const u = new URL(href, location.href);
    const path = href.startsWith('/') ? href : (u.origin === location.origin ? u.pathname + u.search : null);
    if (!path || !ROUTES.test(new URL(path, 'http://x').pathname)) return realFetch(input, init);
    const headers = {}; new Headers(init.headers || {}).forEach((v, k) => { headers[k] = v; });
    const r = await server.handle((init.method || 'GET').toUpperCase(), path, { headers, body: init.body });
    const h = new Headers(); for (const [k, v] of Object.entries(r.headers)) if (k.toLowerCase() !== 'set-cookie') h.set(k, v);
    return new Response(r.status === 204 ? null : r.body, { status: r.status, headers: h });
  };

  class DemoEventSource {
    constructor(path) {
      this.l = {}; this.onerror = null; this.buf = '';
      server.handle('GET', path, { stream: (c) => this.feed(c) }).then((r) => { this.r = r; });
    }
    feed(c) {
      this.buf += c; let i;
      while ((i = this.buf.indexOf('\n\n')) >= 0) {
        const block = this.buf.slice(0, i); this.buf = this.buf.slice(i + 2);
        let ev = 'message', data = '';
        for (const line of block.split('\n')) { if (line.startsWith('event: ')) ev = line.slice(7); else if (line.startsWith('data: ')) data += line.slice(6); }
        if (data) setTimeout(() => (this.l[ev] || []).forEach((f) => f({ data })), 0);
      }
    }
    addEventListener(ev, f) { (this.l[ev] ||= []).push(f); }
    close() { this.r?.close(); }
  }
  window.EventSource = DemoEventSource;

  window.open = (href = '') => {
    if (href.startsWith('/#/display')) { showDisplay(href.slice(1)); return null; }
    if (href.startsWith('/')) { openPath(href); return null; }
    // Pages written by script (provisional receipt, loyalty card)
    let html = '';
    return { document: { write: (s) => { html += s; }, close: () => showDoc(html) }, close() {}, focus() {} };
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (href && href.startsWith('/') && !href.startsWith('/#')) { e.preventDefault(); e.stopPropagation(); openPath(href); }
  }, true);

  if (isDisplay) { document.body.classList.add('demo-embed'); if (!location.hash.startsWith('#/display')) location.hash = location.search.replace(/^.*?embed=display/, '') || '#/display'; }
  else installDemoBar();
  loading.remove();
  await import('../../pos/public/js/app.js');
}

const ACCOUNTS = [
  ['Propriétaire', 'demo@teknons.cm', 'Tout voir : ventes, marges, stock, comptabilité'],
  ['Caissière', 'caisse@teknons.cm', 'La caisse : scanner, encaisser, rendre la monnaie'],
  ['Gérante', 'gerant@teknons.cm', 'Prix, promotions, inventaires, clôture de caisse'],
  ['Magasinier', 'stock@teknons.cm', 'Réceptions fournisseurs et transferts de stock'],
];

function installDemoBar() {
  const b = document.createElement('div'); b.className = 'demo-pill';
  b.innerHTML = `<span>Démo</span><button type="button" data-v>Boutique en ligne</button><button type="button" data-r>Réinitialiser</button>`;
  const v = b.querySelector('[data-v]');
  const sync = () => { const store = location.hash.startsWith('#boutique'); v.textContent = store ? 'Vue gérant' : 'Boutique en ligne'; b.classList.toggle('store', store); };
  v.onclick = () => { location.hash = location.hash.startsWith('#boutique') ? '#/' : '#boutique'; };
  addEventListener('hashchange', sync); sync();
  b.querySelector('[data-r]').onclick = askReset;
  document.body.appendChild(b);
  watchLogin();
}

function askReset() {
    const box = document.createElement('dialog'); box.className = 'demo-doc';
    box.innerHTML = `<div class="demo-doc-box small"><b>Remettre la démo à zéro ?</b><p>Les ventes et changements faits ici seront effacés. La boutique de démonstration revient comme au départ.</p><div class="demo-row"><button type="button" data-no>Annuler</button><button type="button" data-yes class="pri">Réinitialiser</button></div></div>`;
    box.querySelector('[data-no]').onclick = () => { box.close(); box.remove(); };
    box.querySelector('[data-yes]').onclick = async () => { await resetSaved(); try { Object.keys(localStorage).filter((k) => k.startsWith('tk:')).forEach((k) => localStorage.removeItem(k)); } catch {} location.reload(); };
    document.body.appendChild(box); box.showModal();
}

function watchLogin() {
  // One tap to sign in as each role, on the sign-in screen.
  new MutationObserver(() => {
    const f = document.getElementById('authf');
    if (!f || f.dataset.demo) return;
    f.dataset.demo = '1';
    const q = document.createElement('div'); q.className = 'demo-quick';
    q.innerHTML = `<a class="demo-store" href="#boutique"><span>Voir la boutique en ligne</span><small>Comme un client : catalogue, panier, paiement MoMo</small></a><b>Entrer dans la gestion en un clic</b>${ACCOUNTS.map(([r, m, d]) => `<button type="button" data-m="${m}"><span>${r}</span><small>${d}</small></button>`).join('')}<p>Mot de passe de tous les comptes : demo1234 · Code gérant à la caisse : 2580</p><button type="button" class="demo-reset">Remettre la démo à zéro</button>`;
    q.querySelector('.demo-reset').onclick = askReset;
    q.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-m]'); if (!btn) return;
      f.querySelector('[name=email]').value = btn.dataset.m;
      f.querySelector('[name=password]').value = 'demo1234';
      btn.classList.add('wait'); btn.querySelector('small').textContent = 'Connexion…';
      f.requestSubmit();
    });
    f.closest('.card').before(q);
  }).observe(document.getElementById('root'), { childList: true, subtree: true });
}

main();
