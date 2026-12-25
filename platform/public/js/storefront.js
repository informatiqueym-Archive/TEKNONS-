// The shop's public online store: catalogue, product pages, cart, checkout with
// MTN MoMo / Orange Money / payment on delivery, and order tracking.
// No sign-in. Opens at /boutique (or #boutique). Stock is shared with the till.

const CART_KEY = 'tk:store:cart';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => Math.round(Number(n) || 0).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ');
const money = (n) => `${num(n)} FCFA`;
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const qsShop = () => { const m = location.search.match(/[?&]shop=(\d+)/); return m ? `?shop=${m[1]}` : ''; };
async function call(method, path, body) {
  const sep = path.includes('?') ? '&' : '?'; const q = qsShop();
  const res = await fetch(path + (q ? sep + q.slice(1) : ''), { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message || 'Le service ne répond pas, réessayez.');
  return data;
}
const ICON = {
  cart: 'M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20 8H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2-4.3-4.3', check: 'M20 6 9 17l-5-5', shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  plane: 'M2 16l20-7-20-7 4 7-4 7zm4-7h8', truck: 'M3 6h11v10H3zM14 9h4l3 3v4h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  phone: 'M7 2h10v20H7zM11 18h2', back: 'M15 18l-6-6 6-6', x: 'M18 6 6 18M6 6l12 12', wa: 'M3 21l1.6-4.8A9 9 0 1 1 8 19.6zM9 8c0 4 3 7 7 7l1.5-1.5-2.5-1-1 1c-1.5-.5-2.5-1.5-3-3l1-1-1-2.5z',
  store: 'M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6', minus: 'M5 12h14', plus: 'M12 5v14M5 12h14', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
};
const ic = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;

const CSS = `
.sf{--n:#0A2540;--a:#0B8AC9;--a2:#E8F4FB;--ink:#0d1b2e;--mut:#5d6b80;--line:#e3e8ef;--bg:#f5f7fa;--ok:#0f8a5f;--warn:#b25e00;--bad:#c23434;
  font:16px/1.5 'Hanken Grotesk',system-ui,sans-serif;color:var(--ink);background:var(--bg);min-height:100vh;overflow-x:clip}
.sf *{box-sizing:border-box;min-width:0}.sf a{color:inherit;text-decoration:none}.sf button{font:inherit;cursor:pointer}
.sf svg{width:20px;height:20px;flex:none}
.sf-top{position:sticky;top:0;z-index:20;background:var(--n);color:#fff}
.sf-bar{max-width:1240px;margin:0 auto;display:flex;align-items:center;gap:14px;padding:12px 16px}
.sf-logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:19px;line-height:1.1}.sf-logo i{width:38px;height:38px;border-radius:10px;background:var(--a);display:grid;place-items:center;font-style:normal;font-size:18px}
.sf-logo small{display:block;font-weight:500;font-size:12px;opacity:.75}
.sf-logo{flex:1 1 auto;min-width:0}.sf-logo span{min-width:0}@media (max-width:520px){.sf-logo{font-size:16px}}
.sf-search{flex:1;display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.1);border-radius:12px;padding:0 12px;max-width:520px;margin-left:auto}
.sf-search input{flex:1;border:0;background:none;color:#fff;font:inherit;padding:11px 0;outline:none;font-size:16px}.sf-search input::placeholder{color:rgba(255,255,255,.65)}
.sf-cartbtn{position:relative;display:flex;align-items:center;gap:8px;background:var(--a);color:#fff;border:0;border-radius:12px;padding:10px 14px;font-weight:700;min-height:44px}
.sf-cartbtn b{position:absolute;top:-6px;right:-6px;background:#ff7a1a;border-radius:99px;min-width:20px;height:20px;font-size:12px;display:grid;place-items:center;padding:0 5px}
.sf-hero{background:var(--n);color:#fff;padding:18px 16px 28px}
.sf-hero>div{max-width:1240px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:28px;align-items:center}
.sf-hero h1{font-size:clamp(28px,4.4vw,46px);line-height:1.06;margin:4px 0 12px;font-weight:800}.sf-hero p{margin:0 0 18px;opacity:.85;max-width:60ch}
.sf-trust{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.sf-trust div{display:flex;gap:10px;align-items:flex-start;background:rgba(255,255,255,.08);border-radius:12px;padding:12px;font-size:14px}.sf-trust b{display:block;font-size:15px}
.sf-trust svg{color:#6cc4f0;margin-top:2px}
.sf-feat{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:4px}
.sf-feat a{flex:0 0 220px;scroll-snap-align:start;background:#fff;color:var(--ink);border-radius:14px;overflow:hidden}
.sf-feat img{width:100%;aspect-ratio:1;object-fit:cover;display:block;background:#eef2f7}.sf-feat div{padding:10px 12px}.sf-feat b{display:block;font-size:14px;line-height:1.25}
.sf-main{max-width:1240px;margin:0 auto;padding:20px 16px 60px}
.sf-chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;margin-bottom:12px}
.sf-chips button{flex:none;border:1px solid var(--line);background:#fff;border-radius:99px;padding:8px 14px;font-weight:600;color:var(--ink);min-height:40px}
.sf-chips button.on{background:var(--n);border-color:var(--n);color:#fff}.sf-chips small{opacity:.6;margin-left:4px}
.sf-filt{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;align-items:center}
.sf-filt select{border:1px solid var(--line);border-radius:10px;background:#fff;padding:9px 10px;font:inherit;font-size:15px;min-height:42px;color:var(--ink)}
.sf-filt span{margin-left:auto;color:var(--mut);font-size:14px}
.sf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}
.sf-card{background:#fff;border:1px solid var(--line);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;transition:box-shadow .15s}
.sf-card:hover{box-shadow:0 10px 30px rgba(10,37,64,.10)}
.sf-card .ph{position:relative;aspect-ratio:1;background:#eef2f7}.sf-card img{width:100%;height:100%;object-fit:cover;display:block}
.sf-card .bd{padding:12px 14px 14px;display:flex;flex-direction:column;gap:6px;flex:1}
.sf-card h3{font-size:15px;line-height:1.3;margin:0;font-weight:700}
.sf-price{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.sf-price b{font-size:19px;font-weight:800}.sf-price s{color:var(--mut);font-size:13px}
.sf-off{background:#ff7a1a;color:#fff;border-radius:6px;font-size:12px;font-weight:800;padding:1px 6px}
.sf-tags{display:flex;gap:6px;flex-wrap:wrap;font-size:12px}
.sf-tag{border-radius:99px;padding:2px 8px;font-weight:700;background:var(--a2);color:#075d88}.sf-tag.g{background:#e3f6ee;color:var(--ok)}.sf-tag.o{background:#fff1e3;color:var(--warn)}
.sf-badge{position:absolute;left:10px;top:10px}
.sf-stock{font-size:13px;color:var(--warn);font-weight:700;margin-top:auto}.sf-stock.ok{color:var(--ok)}
.sf-card.sold{opacity:.55}.sf-card.sold .sf-stock{color:var(--bad)}
.sf-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:12px;padding:12px 18px;font-weight:700;min-height:48px;background:var(--a);color:#fff;font-size:16px}
.sf-btn.alt{background:#fff;color:var(--n);border:1px solid var(--line)}.sf-btn.dark{background:var(--n)}.sf-btn.wa{background:#1faa53}
.sf-btn[disabled]{opacity:.5;cursor:not-allowed}.sf-btn.full{width:100%}
.sf-back{display:inline-flex;align-items:center;gap:4px;color:var(--mut);font-weight:600;margin-bottom:12px;background:none;border:0;padding:6px 0}
.sf-prod{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:28px;align-items:start}
.sf-gal{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;border-radius:18px;background:#fff;border:1px solid var(--line)}
.sf-gal img{flex:0 0 100%;width:100%;aspect-ratio:1;object-fit:cover;scroll-snap-align:start}
.sf-dots{display:flex;gap:6px;justify-content:center;margin-top:8px}.sf-dots i{width:8px;height:8px;border-radius:99px;background:#c9d2de}
.sf-info h1{font-size:clamp(24px,3vw,34px);line-height:1.12;margin:6px 0 10px}
.sf-info .sf-price b{font-size:30px}
.sf-box{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-top:14px}
.sf-box h3{margin:0 0 8px;font-size:16px}.sf-row{display:flex;gap:10px;align-items:flex-start;font-size:15px;padding:4px 0}.sf-row svg{color:var(--a);margin-top:2px}
.sf-specs{width:100%;border-collapse:collapse;font-size:15px}.sf-specs td{padding:8px 0;border-bottom:1px solid var(--line);vertical-align:top}.sf-specs td:first-child{color:var(--mut);width:40%;padding-right:10px}
.sf-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.sf-actions .sf-btn{flex:1 1 180px}
.sf-sticky{display:none}
.sf-h2{font-size:22px;margin:30px 0 12px}
.sf-cart{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:24px;align-items:start}
.sf-line{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:14px;padding:10px;margin-bottom:10px}
.sf-line img{width:72px;height:72px;border-radius:10px;object-fit:cover;background:#eef2f7}.sf-line .t{flex:1}.sf-line .t b{display:block;font-size:15px;line-height:1.3}
.sf-qty{display:flex;align-items:center;gap:4px}.sf-qty button{width:36px;height:36px;border-radius:10px;border:1px solid var(--line);background:#fff;display:grid;place-items:center}
.sf-form{display:grid;gap:12px}
.sf-form label{display:grid;gap:4px;font-weight:600;font-size:14px}
.sf-form input,.sf-form textarea{border:1px solid var(--line);border-radius:10px;padding:11px 12px;font:inherit;font-size:16px;background:#fff;color:var(--ink)}
.sf-form input:focus,.sf-form textarea:focus,.sf-filt select:focus{outline:2px solid var(--a);outline-offset:1px}
.sf-opts{display:grid;gap:8px}.sf-form .sf-opt,.sf-opt{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:12px;padding:12px;background:#fff;cursor:pointer;font-weight:500}
.sf-opt:has(input:checked){border-color:var(--a);background:var(--a2)}.sf-opt input{margin-top:4px;accent-color:var(--a);width:18px;height:18px}.sf-opt b{display:block}.sf-opt small{color:var(--mut)}
.sf-opt em{margin-left:auto;font-style:normal;font-weight:700;white-space:nowrap}
.sf-sum{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px;position:sticky;top:84px}
.sf-sum div{display:flex;justify-content:space-between;padding:4px 0}.sf-sum .tot{font-size:20px;font-weight:800;border-top:1px solid var(--line);margin-top:6px;padding-top:10px}
.sf-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:16px 0}
.sf-steps div{text-align:center;font-size:13px;font-weight:600;color:var(--mut)}.sf-steps i{display:block;height:6px;border-radius:99px;background:#dde3ea;margin-bottom:6px}
.sf-steps .on{color:var(--ink)}.sf-steps .on i{background:var(--a)}
.sf-note{background:#fff8e6;border:1px solid #f3dca2;border-radius:12px;padding:10px 12px;font-size:14px;color:#6b4d00}
.sf-okbox{background:#e3f6ee;border-radius:14px;padding:14px 16px;color:#0b5e41}
.sf-empty{text-align:center;padding:50px 16px;color:var(--mut)}
.sf-foot{background:var(--n);color:#cfd8e3;padding:30px 16px;font-size:14px}.sf-foot>div{max-width:1240px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px}.sf-foot b{color:#fff;display:block;margin-bottom:6px}
.sf-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--n);color:#fff;border-radius:12px;padding:12px 18px;z-index:60;font-weight:600;max-width:90vw}
.sf-err{color:var(--bad);font-weight:600}
@media(max-width:860px){.sf-hero>div,.sf-prod,.sf-cart{grid-template-columns:minmax(0,1fr)}.sf-sum{position:static}
  .sf-bar{flex-wrap:wrap}.sf-search{order:3;flex-basis:100%;max-width:none}.sf-cartbtn span{display:none}
  .sf-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.sf-card .bd{padding:10px}.sf-price b{font-size:16px}
  .sf-sticky{display:flex;gap:10px;position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid var(--line);padding:10px 12px;z-index:15}.sf-sticky .sf-btn{flex:1}
  .sf-prodwrap{padding-bottom:80px}.sf-trust{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.sf-trust div{padding:10px;font-size:13px}}
`;

let info = null, root = null, filt = { cat: '', brand: '', cond: '', sort: '', q: '' }, poll = null;
const cart = { get: () => ls.get(CART_KEY, []), set: (c) => { ls.set(CART_KEY, c); drawCount(); } };
const count = () => cart.get().reduce((t, l) => t + l.qty, 0);
function toast(msg) { const t = document.createElement('div'); t.className = 'sf-toast'; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 2600); }
function drawCount() { const b = root?.querySelector('#sf-count'); if (b) { const n = count(); b.textContent = n; b.hidden = !n; } }
const go = (h) => { location.hash = h; };
const pct = (it) => (it.new_price > it.price ? Math.round((1 - it.price / it.new_price) * 100) : 0);
const condTag = (it) => `<span class="sf-tag ${['neuf', 'comme_neuf'].includes(it.condition) ? 'g' : it.condition === 'correct' ? 'o' : ''}">${esc(it.condition_label)}</span>`;
const stockTxt = (n) => (n <= 0 ? 'Vendu' : n === 1 ? 'Dernier exemplaire' : n <= 3 ? `Plus que ${n} en stock` : 'En stock');
const waLink = (text) => `https://wa.me/${String(info.shop.whatsapp || '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

export async function mount(el) {
  root = el;
  if (!document.getElementById('sf-css')) { const s = document.createElement('style'); s.id = 'sf-css'; s.textContent = CSS; document.head.append(s); }
  document.documentElement.style.background = '#f5f7fa';
  root.innerHTML = '<div class="sf"><div class="sf-empty">Chargement de la boutique…</div></div>';
  try { info = await call('GET', '/api/store/info'); }
  catch (e) { root.innerHTML = `<div class="sf"><div class="sf-empty"><b>${esc(e.message)}</b></div></div>`; return; }
  document.title = `${info.shop.name} · Boutique en ligne`;
  route();
}
export const mounted = () => !!root?.querySelector('.sf');
/** Leaving the store for the back office: stop the order page's refresh. */
export function unmount() { clearInterval(poll); poll = null; }
const here = () => location.hash.startsWith('#boutique') || location.pathname.replace(/\/+$/, '') === '/boutique';

function shell(inner, { hero = '' } = {}) {
  const s = info.shop;
  return `<div class="sf"><header class="sf-top"><div class="sf-bar">
      <a class="sf-logo" href="#boutique">${s.logo ? `<img src="${esc(s.logo)}" alt="" style="height:38px;border-radius:8px">` : `<i>${esc(s.name.trim()[0] || 'T')}</i>`}<span>${esc(s.name)}<small>Boutique en ligne · ${esc(s.city || '')}</small></span></a>
      <label class="sf-search">${ic('search')}<input id="sf-q" type="search" placeholder="Rechercher un iPhone, un HP, une PS5…" value="${esc(filt.q)}" aria-label="Rechercher"></label>
      <a class="sf-cartbtn" href="#boutique/panier">${ic('cart')}<span>Panier</span><b id="sf-count" hidden>0</b></a></div></header>
    ${hero}<main class="sf-main">${inner}</main>
    <footer class="sf-foot"><div><div><b>${esc(s.name)}</b>${esc(s.about || s.tagline || '')}</div>
      <div><b>Nous trouver</b>${esc(s.pickup_address || s.address || '')}<br>${esc(s.hours || '')}</div>
      <div><b>Nous contacter</b>${esc(s.phone || '')}${s.whatsapp ? `<br><a href="${waLink('Bonjour, je vous contacte depuis votre boutique en ligne.')}" target="_blank" rel="noopener">WhatsApp : +${esc(s.whatsapp)}</a>` : ''}</div>
      <div><b>Paiement</b>MTN MoMo, Orange Money${s.cod ? ', ou à la livraison' : ''}.<br>Boutique propulsée par Teknons.</div></div></footer></div>`;
}
function wireShell() {
  drawCount();
  const q = root.querySelector('#sf-q');
  let t; q?.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { filt.q = q.value; if (!/^#boutique\/?$/.test(location.hash) && location.hash) go('#boutique'); else drawGrid(); }, 250); });
}

export function route() {
  if (!info || !root) return;
  clearInterval(poll); poll = null;
  const h = decodeURIComponent(location.hash.replace(/^#boutique\/?/, ''));
  const [page, arg] = h.split('/');
  if (page === 'a' && arg) return productPage(Number(arg));
  if (page === 'panier') return cartPage();
  if (page === 'commande' && arg) return orderPage(arg);
  return home();
}

// ---------- Home: catalogue ----------
function card(it) {
  const off = pct(it);
  return `<a class="sf-card ${it.available <= 0 ? 'sold' : ''}" href="#boutique/a/${it.id}"><div class="ph">${it.photo ? `<img src="${esc(it.photo)}" alt="${esc(it.name)}" loading="lazy">` : ''}<span class="sf-badge">${condTag(it)}</span></div>
    <div class="bd"><h3>${esc(it.name)}</h3><div class="sf-tags">${it.origin ? `<span class="sf-tag">${ic('plane').replace('width="', 'style="width:12px;height:12px" width="')} ${esc(it.origin)}</span>` : ''}${it.warranty_months ? `<span class="sf-tag g">Garantie ${it.warranty_months} mois</span>` : ''}</div>
    <div class="sf-price"><b>${money(it.price)}</b>${off ? `<s>${money(it.new_price)}</s><span class="sf-off">−${off} %</span>` : ''}</div>
    <div class="sf-stock ${it.available > 3 ? 'ok' : ''}">${stockTxt(it.available)}</div></div></a>`;
}
function home() {
  const s = info.shop;
  const feat = info.items.filter((i) => i.featured && i.available > 0).slice(0, 8);
  const hero = `<section class="sf-hero"><div><div><h1>${esc(s.tagline || `Bienvenue chez ${s.name}`)}</h1>
      <div class="sf-trust"><div>${ic('shield')}<span><b>Testés et garantis</b>Garantie écrite sur chaque appareil</span></div><div>${ic('plane')}<span><b>USA et Europe</b>Importés et contrôlés</span></div>
      <div>${ic('phone')}<span><b>MoMo et Orange Money</b>${s.cod ? 'ou paiement à la livraison' : 'paiement sécurisé'}</span></div><div>${ic('truck')}<span><b>Livraison ${money(s.delivery_fee_city)}</b>à ${esc(s.city)}, retrait gratuit</span></div></div></div>
      ${feat.length ? `<div><div style="font-weight:700;margin-bottom:8px">Coups de cœur</div><div class="sf-feat">${feat.map((i) => `<a href="#boutique/a/${i.id}"><img src="${esc(i.photo)}" alt=""><div><b>${esc(i.name)}</b>${money(i.price)}</div></a>`).join('')}</div></div>` : ''}</div></section>`;
  root.innerHTML = shell(`<div class="sf-chips" id="sf-cats"></div><div class="sf-filt">
      <select id="sf-brand" aria-label="Marque"><option value="">Toutes les marques</option>${info.brands.map((b) => `<option ${filt.brand === b.name ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>
      <select id="sf-cond" aria-label="État"><option value="">Tous les états</option>${Object.entries(info.conditions).map(([k, v]) => `<option value="${k}" ${filt.cond === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>
      <select id="sf-sort" aria-label="Trier"><option value="">Les plus demandés</option><option value="asc" ${filt.sort === 'asc' ? 'selected' : ''}>Prix croissant</option><option value="desc" ${filt.sort === 'desc' ? 'selected' : ''}>Prix décroissant</option></select>
      <span id="sf-n"></span></div><div class="sf-grid" id="sf-grid"></div>`, { hero });
  wireShell();
  for (const [id, k] of [['sf-brand', 'brand'], ['sf-cond', 'cond'], ['sf-sort', 'sort']]) root.querySelector('#' + id).addEventListener('change', (e) => { filt[k] = e.target.value; drawGrid(); });
  drawGrid();
}
function drawGrid() {
  const cats = root.querySelector('#sf-cats'); const grid = root.querySelector('#sf-grid'); if (!grid) return;
  cats.innerHTML = [`<button data-c="" class="${filt.cat ? '' : 'on'}">Tout<small>${info.items.length}</small></button>`, ...info.categories.map((c) => `<button data-c="${c.id}" class="${String(filt.cat) === String(c.id) ? 'on' : ''}">${esc(c.name)}<small>${c.n}</small></button>`)].join('');
  cats.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { filt.cat = b.dataset.c; drawGrid(); }));
  const q = filt.q.trim().toLowerCase();
  let list = info.items.filter((i) => (!filt.cat || String(i.category_id) === String(filt.cat)) && (!filt.brand || i.brand === filt.brand) && (!filt.cond || i.condition === filt.cond)
    && (!q || `${i.name} ${i.brand} ${i.category}`.toLowerCase().includes(q)));
  if (filt.sort) list = list.slice().sort((a, b) => (filt.sort === 'asc' ? a.price - b.price : b.price - a.price));
  list = list.filter((i) => i.available > 0).concat(list.filter((i) => i.available <= 0));
  root.querySelector('#sf-n').textContent = `${list.length} article${list.length > 1 ? 's' : ''}`;
  grid.innerHTML = list.map(card).join('') || '<div class="sf-empty" style="grid-column:1/-1">Aucun article ne correspond. Essayez une autre recherche.</div>';
}

// ---------- Product ----------
async function productPage(id) {
  let it;
  try { it = await call('GET', `/api/store/items/${id}`); } catch (e) { root.innerHTML = shell(`<div class="sf-empty"><b>${esc(e.message)}</b><p><a class="sf-btn" href="#boutique">Voir les autres articles</a></p></div>`); wireShell(); return; }
  const off = pct(it); const s = info.shop;
  const related = info.items.filter((i) => i.category_id === it.category_id && i.id !== it.id && i.available > 0).slice(0, 4);
  const inCart = cart.get().find((l) => l.id === it.id)?.qty || 0;
  const canAdd = it.available > inCart;
  root.innerHTML = shell(`<div class="sf-prodwrap"><button class="sf-back" id="sf-back">${ic('back')} Retour au catalogue</button>
    <div class="sf-prod"><div><div class="sf-gal" id="sf-gal">${(it.photos.length ? it.photos : ['']).map((p) => `<img src="${esc(p)}" alt="${esc(it.name)}">`).join('')}</div>${it.photos.length > 1 ? `<div class="sf-dots">${it.photos.map(() => '<i></i>').join('')}</div>` : ''}</div>
    <div class="sf-info"><div class="sf-tags">${condTag(it)}${it.brand ? `<span class="sf-tag">${esc(it.brand)}</span>` : ''}${it.category ? `<span class="sf-tag">${esc(it.category)}</span>` : ''}</div>
      <h1>${esc(it.name)}</h1><div class="sf-price"><b>${money(it.price)}</b>${off ? `<s>Neuf : ${money(it.new_price)}</s><span class="sf-off">Vous économisez ${off} %</span>` : ''}</div>
      <div class="sf-stock ${it.available > 3 ? 'ok' : ''}" style="margin-top:8px">${stockTxt(it.available)}</div>
      <div class="sf-actions"><button class="sf-btn" id="sf-add" ${canAdd ? '' : 'disabled'}>${ic('cart')} ${it.available <= 0 ? 'Déjà vendu' : canAdd ? 'Ajouter au panier' : 'Déjà dans votre panier'}</button>
        <button class="sf-btn dark" id="sf-buy" ${it.available > 0 ? '' : 'disabled'}>Acheter maintenant</button></div>
      ${s.whatsapp ? `<a class="sf-btn wa full" style="margin-top:10px" target="_blank" rel="noopener" href="${waLink(`Bonjour, je suis intéressé(e) par « ${it.name} » à ${money(it.price)} vu sur votre boutique en ligne. Est-il toujours disponible ?`)}">${ic('wa')} Poser une question sur WhatsApp</a>` : ''}
      <div class="sf-box">${it.warranty_months ? `<div class="sf-row">${ic('shield')}<span><b>Garantie ${it.warranty_months} mois</b> en boutique, sur présentation du ticket.</span></div>` : ''}
        ${it.origin ? `<div class="sf-row">${ic('plane')}<span>Importé de <b>${esc(it.origin)}</b>, contrôlé dans notre atelier.</span></div>` : ''}
        <div class="sf-row">${ic('truck')}<span>Livraison à ${esc(s.city)} : <b>${money(s.delivery_fee_city)}</b>, autres villes : ${money(s.delivery_fee_other)}. Retrait gratuit en boutique.</span></div>
        <div class="sf-row">${ic('phone')}<span>Paiement MTN MoMo, Orange Money${s.cod ? ' ou à la livraison' : ''}.</span></div></div>
      ${it.specs.length ? `<div class="sf-box"><h3>Caractéristiques</h3><table class="sf-specs">${it.specs.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></div>` : ''}
      ${it.description ? `<div class="sf-box"><h3>L'avis de notre technicien</h3><p style="margin:0">${esc(it.description)}</p></div>` : ''}</div></div>
    ${related.length ? `<h2 class="sf-h2">Dans la même catégorie</h2><div class="sf-grid">${related.map(card).join('')}</div>` : ''}
    <div class="sf-sticky"><div style="align-self:center"><b>${money(it.price)}</b></div><button class="sf-btn" id="sf-add2" ${canAdd ? '' : 'disabled'}>${canAdd ? 'Ajouter au panier' : it.available <= 0 ? 'Vendu' : 'Dans le panier'}</button></div></div>`);
  wireShell(); window.scrollTo(0, 0);
  root.querySelector('#sf-back').onclick = () => (history.length > 1 ? history.back() : go('#boutique'));
  const add = (then) => {
    const c = cart.get(); const l = c.find((x) => x.id === it.id);
    if (l) { if (l.qty < it.available) l.qty++; } else c.push({ id: it.id, qty: 1, name: it.name, price: it.price, photo: it.photos[0] || '' });
    cart.set(c);
    if (then) go('#boutique/panier'); else { toast('Ajouté au panier'); productPage(id); }
  };
  root.querySelector('#sf-add').onclick = () => add(false);
  root.querySelector('#sf-add2').onclick = () => add(false);
  root.querySelector('#sf-buy').onclick = () => (inCart ? go('#boutique/panier') : add(true));
}

// ---------- Cart and checkout ----------
function cartPage() {
  const s = info.shop; const byId = Object.fromEntries(info.items.map((i) => [i.id, i]));
  let c = cart.get().filter((l) => byId[l.id] && byId[l.id].available > 0).map((l) => ({ ...l, qty: Math.min(l.qty, byId[l.id].available), price: byId[l.id].price }));
  cart.set(c);
  if (!c.length) { root.innerHTML = shell(`<div class="sf-empty"><h2>Votre panier est vide</h2><p>Parcourez nos téléphones, ordinateurs et consoles.</p><a class="sf-btn" href="#boutique">Voir le catalogue</a></div>`); wireShell(); return; }
  const saved = ls.get('tk:store:me', {});
  root.innerHTML = shell(`<button class="sf-back" onclick="location.hash='#boutique'">${ic('back')} Continuer mes achats</button><h1 style="margin:0 0 14px;font-size:28px">Votre commande</h1>
    <div class="sf-cart"><div><div id="sf-lines"></div>
      <form class="sf-form sf-box" id="sf-f" novalidate><h3>Vos coordonnées</h3>
        <label>Nom et prénom<input name="name" required autocomplete="name" value="${esc(saved.name || '')}"></label>
        <label>Téléphone (pour la livraison et le paiement)<input name="phone" type="tel" required inputmode="tel" placeholder="6 77 12 34 56" value="${esc(saved.phone || '')}"></label>
        <h3 style="margin-top:6px">Livraison</h3><div class="sf-opts">
          <label class="sf-opt"><input type="radio" name="delivery" value="pickup" checked><span><b>Retrait en boutique</b><small>${esc(s.pickup_address || s.address || '')}</small></span><em>Gratuit</em></label>
          <label class="sf-opt"><input type="radio" name="delivery" value="city"><span><b>Livraison à ${esc(s.city)}</b><small>Sous 24 h, vous payez à la réception si vous le souhaitez</small></span><em>${money(s.delivery_fee_city)}</em></label>
          <label class="sf-opt"><input type="radio" name="delivery" value="other"><span><b>Autre ville</b><small>Expédition par agence de voyage</small></span><em>${money(s.delivery_fee_other)}</em></label></div>
        <div id="sf-addr" hidden><label>Ville<input name="city" value="${esc(saved.city || s.city)}"></label><label style="margin-top:10px">Adresse ou repère<input name="address" placeholder="Quartier, rue, repère" value="${esc(saved.address || '')}"></label></div>
        <h3 style="margin-top:6px">Paiement</h3><div class="sf-opts">
          ${s.momo.mtn_momo ? '<label class="sf-opt"><input type="radio" name="payment_method" value="mtn_momo" checked><span><b>MTN Mobile Money</b><small>Vous confirmez avec votre code secret sur votre téléphone</small></span></label>' : ''}
          ${s.momo.orange_money ? `<label class="sf-opt"><input type="radio" name="payment_method" value="orange_money" ${s.momo.mtn_momo ? '' : 'checked'}><span><b>Orange Money</b><small>Vous confirmez avec votre code secret sur votre téléphone</small></span></label>` : ''}
          ${s.cod ? `<label class="sf-opt"><input type="radio" name="payment_method" value="cod" ${s.momo.mtn_momo || s.momo.orange_money ? '' : 'checked'}><span><b>Payer à la livraison ou au retrait</b><small>En espèces ou Mobile Money, quand vous recevez l'appareil</small></span></label>` : ''}</div>
        <label>Message pour la boutique (facultatif)<textarea name="note" rows="2" placeholder="Couleur, heure de livraison…"></textarea></label>
        <p class="sf-err" id="sf-err" hidden></p></form></div>
      <aside class="sf-sum" id="sf-sum"></aside></div>`);
  wireShell();
  const f = root.querySelector('#sf-f');
  const draw = () => {
    root.querySelector('#sf-lines').innerHTML = c.map((l) => `<div class="sf-line"><img src="${esc(l.photo)}" alt=""><div class="t"><b>${esc(l.name)}</b>${money(l.price)}</div>
      <div class="sf-qty"><button type="button" data-m="${l.id}" aria-label="Moins">${ic(l.qty > 1 ? 'minus' : 'trash')}</button><b style="min-width:22px;text-align:center">${l.qty}</b><button type="button" data-p="${l.id}" aria-label="Plus" ${l.qty >= byId[l.id].available ? 'disabled' : ''}>${ic('plus')}</button></div></div>`).join('');
    const sub = c.reduce((t, l) => t + l.qty * l.price, 0); const d = f.delivery.value; const fee = d === 'pickup' ? 0 : d === 'city' ? s.delivery_fee_city : s.delivery_fee_other;
    root.querySelector('#sf-addr').hidden = d === 'pickup';
    const pm = f.payment_method.value;
    root.querySelector('#sf-sum').innerHTML = `<h3 style="margin:0 0 8px">Récapitulatif</h3><div><span>Articles (${c.reduce((t, l) => t + l.qty, 0)})</span><b>${money(sub)}</b></div><div><span>Livraison</span><b>${fee ? money(fee) : 'Gratuit'}</b></div>
      <div class="tot"><span>Total</span><span>${money(sub + fee)}</span></div>
      <button class="sf-btn full" id="sf-go" style="margin-top:12px">${pm === 'cod' ? 'Valider ma commande' : 'Commander et payer'} · ${money(sub + fee)}</button>
      <p style="font-size:13px;color:var(--mut);margin:10px 0 0">${pm === 'cod' ? 'Vous payez à la réception. La boutique vous appelle pour confirmer.' : 'Après validation, vous recevez la demande de paiement sur votre téléphone.'} L'article est réservé pour vous dès la commande.</p>`;
    root.querySelector('#sf-go').onclick = submit;
    root.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { const l = c.find((x) => x.id === Number(b.dataset.m)); l.qty--; c = c.filter((x) => x.qty > 0); cart.set(c); if (!c.length) cartPage(); else draw(); }));
    root.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { const l = c.find((x) => x.id === Number(b.dataset.p)); if (l.qty < byId[l.id].available) l.qty++; cart.set(c); draw(); }));
  };
  f.addEventListener('change', (e) => { if (e.target.type === 'radio') draw(); });
  const submit = async () => {
    const err = root.querySelector('#sf-err'); err.hidden = true;
    const v = Object.fromEntries(new FormData(f));
    const fail = (m) => { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    if (!v.name.trim()) return fail('Indiquez votre nom.');
    if (v.phone.replace(/\D/g, '').length < 9) return fail('Indiquez un numéro de téléphone valide, par exemple 6 77 12 34 56.');
    if (v.delivery !== 'pickup' && !String(v.address || '').trim()) return fail('Indiquez votre adresse ou un repère pour la livraison.');
    const btn = root.querySelector('#sf-go'); btn.disabled = true; btn.textContent = 'Envoi de la commande…';
    try {
      const o = await call('POST', '/api/store/orders', { ...v, lines: c.map((l) => ({ product_id: l.id, qty: l.qty })) });
      ls.set('tk:store:me', { name: v.name, phone: v.phone, city: v.city, address: v.address });
      const mine = ls.get('tk:store:orders', []); mine.unshift(o.token); ls.set('tk:store:orders', mine.slice(0, 20));
      cart.set([]);
      info = await call('GET', '/api/store/info');
      go(`#boutique/commande/${o.token}`);
    } catch (e) { btn.disabled = false; fail(e.message); draw(); }
  };
  draw();
}

// ---------- Order tracking and Mobile Money payment ----------
const STEPS = [['new', 'Reçue'], ['confirmed', 'Confirmée'], ['shipped', 'En route'], ['delivered', 'Livrée']];
async function orderPage(token) {
  let o;
  try { o = await call('GET', `/api/store/orders/${encodeURIComponent(token)}`); } catch (e) { root.innerHTML = shell(`<div class="sf-empty"><b>${esc(e.message)}</b></div>`); wireShell(); return; }
  const idx = STEPS.findIndex(([k]) => k === o.status);
  const momo = o.payment_method !== 'cod';
  const provider = o.payment_method === 'orange_money' ? 'Orange Money' : 'MTN MoMo';
  const payBox = !momo ? `<div class="sf-box"><h3>Paiement à la ${o.delivery === 'pickup' ? 'boutique' : 'livraison'}</h3><p style="margin:0">Vous payez <b>${money(o.total)}</b> en espèces ou Mobile Money ${o.delivery === 'pickup' ? 'au retrait' : 'au livreur'}.</p></div>`
    : o.payment_status === 'paid' ? `<div class="sf-okbox"><b>Paiement reçu · ${money(o.total)}</b><br>${provider}${o.momo_tx ? ` · transaction ${esc(o.momo_tx)}` : ''}</div>`
      : `<div class="sf-box" id="sf-pay"><h3>Payer avec ${provider}</h3>
        ${o.payment_status === 'pending' ? `<p style="margin:0 0 10px"><b>Regardez votre téléphone</b> : confirmez le paiement de ${money(o.total)} avec votre code secret ${provider}.</p><p class="sf-stock">En attente de votre confirmation…</p>`
          : `${o.payment_status === 'failed' ? '<p class="sf-err">Le paiement n\'a pas abouti. Vous pouvez réessayer.</p>' : ''}<form class="sf-form" id="sf-pf"><label>Numéro ${provider}<input name="phone" type="tel" inputmode="tel" value="${esc(o.phone.replace(/^237/, ''))}"></label>
            <button class="sf-btn full">Recevoir la demande de paiement · ${money(o.total)}</button></form>`}
        ${info.shop.momo.demo ? '<p class="sf-note" style="margin:10px 0 0">Démonstration : aucun argent n\'est prélevé, le paiement est confirmé automatiquement après 5 secondes.</p>' : ''}</div>`;
  root.innerHTML = shell(`<div style="max-width:760px;margin:0 auto">
    <div class="sf-okbox" style="background:var(--a2);color:var(--n)"><b style="font-size:20px">${o.status === 'cancelled' ? 'Commande annulée' : 'Merci, votre commande est enregistrée !'}</b><br>Commande <b>${esc(o.number)}</b> · ${esc(o.name)} · ${new Date(o.created_at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</div>
    ${o.status !== 'cancelled' ? `<div class="sf-steps">${STEPS.map(([k, l], i) => `<div class="${i <= idx ? 'on' : ''}"><i></i>${o.delivery === 'pickup' && k === 'shipped' ? 'Prête' : l}</div>`).join('')}</div>` : ''}
    ${o.status !== 'cancelled' ? payBox : ''}
    <div class="sf-box"><h3>Vos articles</h3>${o.lines.map((l) => `<div class="sf-line" style="border:0;padding:6px 0;margin:0"><img src="${esc(l.photo)}" alt=""><div class="t"><b>${esc(l.description)}</b>${l.qty} × ${money(l.unit_price)}</div><b>${money(l.total)}</b></div>`).join('')}
      <div class="sf-sum" style="position:static;border:0;padding:8px 0 0"><div><span>Livraison</span><b>${o.delivery_fee ? money(o.delivery_fee) : 'Gratuit'}</b></div><div class="tot"><span>Total</span><span>${money(o.total)}</span></div></div></div>
    <div class="sf-box"><h3>${o.delivery === 'pickup' ? 'Retrait en boutique' : 'Livraison'}</h3><p style="margin:0">${o.delivery === 'pickup' ? esc(o.shop.pickup_address || '') + (o.shop.hours ? `<br>${esc(o.shop.hours)}` : '') : `${esc(o.address)}, ${esc(o.city)}`}</p></div>
    ${o.shop.whatsapp ? `<a class="sf-btn wa full" style="margin-top:14px" target="_blank" rel="noopener" href="${waLink(`Bonjour, au sujet de ma commande ${o.number} (${o.name}).`)}">${ic('wa')} Une question ? Écrivez-nous sur WhatsApp</a>` : ''}
    <p style="text-align:center;margin-top:18px"><a class="sf-btn alt" href="#boutique">Retour à la boutique</a></p></div>`);
  wireShell(); window.scrollTo(0, 0);
  root.querySelector('#sf-pf')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Envoi de la demande…';
    try { await call('POST', `/api/store/orders/${encodeURIComponent(token)}/pay`, { provider: o.payment_method, phone: e.target.phone.value }); orderPage(token); }
    catch (err) { b.disabled = false; b.textContent = 'Réessayer'; toast(err.message); }
  });
  if (o.payment_status === 'pending') poll = setInterval(async () => { try { const x = await call('GET', `/api/store/orders/${encodeURIComponent(token)}/pay`); if (!here()) return unmount(); if (x.payment_status !== 'pending') { clearInterval(poll); orderPage(token); } } catch {} }, 2000);
  else if (!['delivered', 'cancelled'].includes(o.status)) poll = setInterval(async () => { try { const x = await call('GET', `/api/store/orders/${encodeURIComponent(token)}`); if (!here()) return unmount(); if (x.status !== o.status || x.payment_status !== o.payment_status) orderPage(token); } catch {} }, 15000);
}
