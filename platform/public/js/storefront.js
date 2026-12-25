// The shop's public online store: catalogue, product pages, cart, checkout with
// MTN MoMo / Orange Money / payment on delivery, and order tracking.
// No sign-in. Opens at /boutique (or #boutique). Stock is shared with the till.

import { CONDITIONS, CONDITION_KEYS, DEFECTS, DEFECT_GROUPS, condLabel, gradeLabel, defectLabel, enText } from './eshop-terms.js';

const CART_KEY = 'tk:store:cart';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const qsShop = () => { const m = location.search.match(/[?&]shop=(\d+)/); return m ? `?shop=${m[1]}` : ''; };
async function call(method, path, body) {
  const sep = path.includes('?') ? '&' : '?'; const q = qsShop();
  const res = await fetch(path + (q ? sep + q.slice(1) : ''), { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message || (lang === 'en' ? 'The service is not responding, try again.' : 'Le service ne répond pas, réessayez.'));
  return data;
}
const ICON = {
  cart: 'M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20 8H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2-4.3-4.3', check: 'M20 6 9 17l-5-5', shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  plane: 'M2 16l20-7-20-7 4 7-4 7zm4-7h8', truck: 'M3 6h11v10H3zM14 9h4l3 3v4h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  phone: 'M7 2h10v20H7zM11 18h2', back: 'M15 18l-6-6 6-6', x: 'M18 6 6 18M6 6l12 12', wa: 'M3 21l1.6-4.8A9 9 0 1 1 8 19.6zM9 8c0 4 3 7 7 7l1.5-1.5-2.5-1-1 1c-1.5-.5-2.5-1.5-3-3l1-1-1-2.5z',
  store: 'M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6', alert: 'M12 3 2 20h20zM12 10v4M12 17h.01', globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z', pin: 'M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', minus: 'M5 12h14', plus: 'M12 5v14M5 12h14', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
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
.sf-logo{flex:1 1 auto;min-width:0}.sf-logo span{min-width:0}.sf-lang-short{display:none}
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

const CSS2 = `
.sf-lang{display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.1);color:#fff;border:0;border-radius:12px;padding:10px 12px;font-weight:700;min-height:44px}
.sf-lang svg{width:18px;height:18px}
.sf-conds{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;margin-bottom:10px}
.sf-conds button{flex:none;display:flex;flex-direction:column;align-items:flex-start;border:1px solid var(--line);background:#fff;border-radius:12px;padding:8px 14px;color:var(--ink);text-align:left;min-height:44px}
.sf-conds button b{font-size:15px}.sf-conds button small{color:var(--mut);font-size:12px;line-height:1.2}
.sf-conds button.on{border-color:var(--n);box-shadow:inset 0 0 0 1px var(--n);background:#eef4fa}
.sf-tag.b{background:#e6eefc;color:#1f4fb3}.sf-tag.rd{background:#fde8e8;color:var(--bad)}
.sf-def{font-size:12.5px;font-weight:700;display:flex;align-items:center;gap:4px}.sf-def svg{width:14px;height:14px}
.sf-def.ok{color:var(--ok)}.sf-def.w{color:var(--warn)}.sf-def.rd{color:var(--bad)}
.sf-cond{border-radius:14px;padding:14px 16px;margin-top:14px;border:1px solid var(--line);background:#fff}
.sf-cond h3{margin:0 0 2px;font-size:17px}.sf-cond>p{margin:0 0 8px;color:var(--mut);font-size:14px}
.sf-cond.w{border-color:#f3cf9b;background:#fffaf2}.sf-cond.rd{border-color:#f1b5b5;background:#fff6f6}.sf-cond.ok{border-color:#bfe6d4;background:#f4fbf8}
.sf-cond h4{margin:10px 0 4px;font-size:13px;text-transform:uppercase;letter-spacing:.03em;color:var(--mut)}
.sf-cond ul{margin:0;padding:0;list-style:none;display:grid;gap:4px}.sf-cond li{display:flex;gap:8px;align-items:flex-start;font-size:15px}
.sf-cond li svg{flex:none;width:18px;height:18px;margin-top:2px}.sf-cond li.w svg{color:var(--warn)}.sf-cond li.rd svg{color:var(--bad)}.sf-cond li.ok svg{color:var(--ok)}
.sf-days{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}
.sf-days button{flex:none;border:1px solid var(--line);background:#fff;border-radius:12px;padding:8px 12px;min-width:76px;text-align:center;color:var(--ink);line-height:1.2}
.sf-days button b{display:block;font-size:15px}.sf-days button small{color:var(--mut);font-size:12px}
.sf-days button.on{border-color:var(--a);background:var(--a2);box-shadow:inset 0 0 0 1px var(--a)}
.sf-form select{border:1px solid var(--line);border-radius:10px;padding:11px 12px;font:inherit;font-size:16px;background:#fff;color:var(--ink)}
.sf-geo{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.sf-geo small{color:var(--mut)}.sf-geo .ok{color:var(--ok);font-weight:700}
.sf-2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
@media(max-width:520px){.sf-bar{gap:8px}.sf-logo{font-size:15px;flex:1 1 0}.sf-logo i{width:34px;height:34px;flex:none}.sf-lang{padding:8px 10px}.sf-cartbtn{padding:10px 12px}.sf-lang span{display:none}.sf-lang-short{display:inline}.sf-2{grid-template-columns:minmax(0,1fr)}}
`;

let lang = (() => { try { return localStorage.getItem('tk:lang') || ((navigator.language || '').startsWith('en') ? 'en' : 'fr'); } catch { return 'fr'; } })();
const T = (fr, en) => (lang === 'en' ? en : fr);
const tx = (s) => (lang === 'en' ? enText(s) : s);
const num = (n) => Math.round(Number(n) || 0).toLocaleString(lang === 'en' ? 'en-US' : 'fr-FR').replace(/\u202f|\u00a0/g, ' ');
const money = (n) => `${num(n)} FCFA`;
const loc = () => (lang === 'en' ? 'en-GB' : 'fr-FR');

let info = null, root = null, filt = { cat: '', brand: '', cond: '', sort: '', q: '' }, poll = null;
const cart = { get: () => ls.get(CART_KEY, []), set: (c) => { ls.set(CART_KEY, c); drawCount(); } };
const count = () => cart.get().reduce((t, l) => t + l.qty, 0);
function toast(msg) { const t = document.createElement('div'); t.className = 'sf-toast'; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 2600); }
function drawCount() { const b = root?.querySelector('#sf-count'); if (b) { const n = count(); b.textContent = n; b.hidden = !n; } }
const go = (h) => { location.hash = h; };
const pct = (it) => (it.new_price > it.price ? Math.round((1 - it.price / it.new_price) * 100) : 0);
const condTag = (it) => `<span class="sf-tag ${CONDITIONS[it.condition]?.tone || ''}">${esc(condLabel(it.condition, lang))}${it.grade && ['occasion', 'reconditionne'].includes(it.condition) ? ` · ${esc(gradeLabel(it.grade, lang))}` : ''}</span>`;
const nDefects = (it) => (it.defects || []).filter((k) => DEFECTS[k]?.g !== 'box').length + (it.defects_note ? 1 : 0);
function defectLine(it) {
  if (it.condition === 'pieces') return `<span class="sf-def rd">${ic('alert')}${T('Ne fonctionne pas', 'Not working')}</span>`;
  const n = nDefects(it);
  if (n) return `<span class="sf-def w">${ic('alert')}${n} ${T(n > 1 ? 'défauts signalés' : 'défaut signalé', n > 1 ? 'defects listed' : 'defect listed')}</span>`;
  return `<span class="sf-def ok">${ic('check')}${T('Aucun défaut', 'No defects')}</span>`;
}
const stockTxt = (n) => (n <= 0 ? T('Vendu', 'Sold') : n === 1 ? T('Dernier exemplaire', 'Last one') : n <= 3 ? T(`Plus que ${n} en stock`, `Only ${n} left`) : T('En stock', 'In stock'));
const waLink = (text) => `https://wa.me/${String(info.shop.whatsapp || '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
const shopTxt = (k) => (lang === 'en' && info.shop[`${k}_en`]) || info.shop[k] || '';

export async function mount(el) {
  root = el;
  if (!document.getElementById('sf-css')) { const s = document.createElement('style'); s.id = 'sf-css'; s.textContent = CSS + CSS2; document.head.append(s); }
  document.documentElement.style.background = '#f5f7fa';
  root.innerHTML = `<div class="sf"><div class="sf-empty">${T('Chargement de la boutique…', 'Loading the store…')}</div></div>`;
  try { info = await call('GET', '/api/store/info'); }
  catch (e) { root.innerHTML = `<div class="sf"><div class="sf-empty"><b>${esc(e.message)}</b></div></div>`; return; }
  route();
}
export const mounted = () => !!root?.querySelector('.sf');
/** Leaving the store for the back office: stop the order page's refresh. */
export function unmount() { clearInterval(poll); poll = null; }
const here = () => location.hash.startsWith('#boutique') || location.pathname.replace(/\/+$/, '') === '/boutique';
function setLang(l) {
  lang = l; try { localStorage.setItem('tk:lang', l); } catch {}
  document.documentElement.lang = l; route();
}

function shell(inner, { hero = '' } = {}) {
  const s = info.shop;
  document.title = `${s.name} · ${T('Boutique en ligne', 'Online store')}`;
  return `<div class="sf"><header class="sf-top"><div class="sf-bar">
      <a class="sf-logo" href="#boutique">${s.logo ? `<img src="${esc(s.logo)}" alt="" style="height:38px;border-radius:8px">` : `<i>${esc(s.name.trim()[0] || 'T')}</i>`}<span>${esc(s.name)}<small>${T('Boutique en ligne', 'Online store')} · ${esc(s.city || '')}</small></span></a>
      <label class="sf-search">${ic('search')}<input id="sf-q" type="search" placeholder="${T('Rechercher un iPhone, un HP, une PS5…', 'Search an iPhone, an HP, a PS5…')}" value="${esc(filt.q)}" aria-label="${T('Rechercher', 'Search')}"></label>
      <button class="sf-lang" id="sf-lang" type="button" title="${T('Switch to English', 'Passer en français')}">${ic('globe')}<span>${T('English', 'Français')}</span><b class="sf-lang-short">${T('EN', 'FR')}</b></button>
      <a class="sf-cartbtn" href="#boutique/panier">${ic('cart')}<span>${T('Panier', 'Cart')}</span><b id="sf-count" hidden>0</b></a></div></header>
    ${hero}<main class="sf-main">${inner}</main>
    <footer class="sf-foot"><div><div><b>${esc(s.name)}</b>${esc(shopTxt('about') || shopTxt('tagline'))}</div>
      <div><b>${T('Nous trouver', 'Find us')}</b>${esc(s.pickup_address || s.address || '')}<br>${esc(shopTxt('hours'))}</div>
      <div><b>${T('Nous contacter', 'Contact us')}</b>${esc(s.phone || '')}${s.whatsapp ? `<br><a href="${waLink(T('Bonjour, je vous contacte depuis votre boutique en ligne.', 'Hello, I am contacting you from your online store.'))}" target="_blank" rel="noopener">WhatsApp : +${esc(s.whatsapp)}</a>` : ''}</div>
      <div><b>${T('Paiement', 'Payment')}</b>MTN MoMo, Orange Money${s.cod ? T(', ou à la livraison', ', or on delivery') : ''}.<br>${T('Boutique propulsée par Teknons.', 'Store powered by Teknons.')}</div></div></footer></div>`;
}
function wireShell() {
  drawCount();
  const q = root.querySelector('#sf-q');
  let t; q?.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { filt.q = q.value; if (!/^#boutique\/?$/.test(location.hash) && location.hash) go('#boutique'); else drawGrid(); }, 250); });
  root.querySelector('#sf-lang').onclick = () => setLang(lang === 'en' ? 'fr' : 'en');
}

export function route() {
  if (!info || !root) return;
  clearInterval(poll); poll = null;
  document.documentElement.lang = lang;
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
  return `<a class="sf-card ${it.available <= 0 ? 'sold' : ''}" href="#boutique/a/${it.id}"><div class="ph">${it.photo ? `<img src="${esc(it.photo)}" alt="${esc(tx(it.name))}" loading="lazy">` : ''}<span class="sf-badge">${condTag(it)}</span></div>
    <div class="bd"><h3>${esc(tx(it.name))}</h3>${defectLine(it)}<div class="sf-tags">${it.origin ? `<span class="sf-tag">${ic('plane').replace('width="', 'style="width:12px;height:12px" width="')} ${esc(tx(it.origin))}</span>` : ''}${it.warranty_months ? `<span class="sf-tag g">${T(`Garantie ${it.warranty_months} mois`, `${it.warranty_months}-month warranty`)}</span>` : ''}</div>
    <div class="sf-price"><b>${money(it.price)}</b>${off ? `<s>${money(it.new_price)}</s><span class="sf-off">−${off} %</span>` : ''}</div>
    <div class="sf-stock ${it.available > 3 ? 'ok' : ''}">${stockTxt(it.available)}</div></div></a>`;
}
function home() {
  const s = info.shop;
  const feat = info.items.filter((i) => i.featured && i.available > 0).slice(0, 8);
  const tagline = lang === 'en' ? (s.tagline_en || `Welcome to ${s.name}`) : (s.tagline || `Bienvenue chez ${s.name}`);
  const hero = `<section class="sf-hero"><div><div><h1>${esc(tagline)}</h1>
      <div class="sf-trust"><div>${ic('shield')}<span><b>${T('Testés et garantis', 'Tested, with warranty')}</b>${T('Défauts écrits sur chaque fiche', 'Defects written on every listing')}</span></div><div>${ic('plane')}<span><b>${T('USA et Europe', 'USA and Europe')}</b>${T('Importés et contrôlés', 'Imported and checked')}</span></div>
      <div>${ic('phone')}<span><b>${T('MoMo et Orange Money', 'MoMo and Orange Money')}</b>${s.cod ? T('ou paiement à la livraison', 'or pay on delivery') : T('paiement sécurisé', 'secure payment')}</span></div><div>${ic('truck')}<span><b>${T('Livraison', 'Delivery')} ${money(s.delivery_fee_city)}</b>${T(`à ${esc(s.city)}, le jour et l'heure de votre choix`, `in ${esc(s.city)}, on the day and time you choose`)}</span></div></div></div>
      ${feat.length ? `<div><div style="font-weight:700;margin-bottom:8px">${T('Coups de cœur', 'Our picks')}</div><div class="sf-feat">${feat.map((i) => `<a href="#boutique/a/${i.id}"><img src="${esc(i.photo)}" alt=""><div><b>${esc(tx(i.name))}</b>${money(i.price)}</div></a>`).join('')}</div></div>` : ''}</div></section>`;
  root.innerHTML = shell(`<div class="sf-conds" id="sf-conds"></div><div class="sf-chips" id="sf-cats"></div><div class="sf-filt">
      <select id="sf-brand" aria-label="${T('Marque', 'Brand')}"><option value="">${T('Toutes les marques', 'All brands')}</option>${info.brands.map((b) => `<option value="${esc(b.name)}" ${filt.brand === b.name ? 'selected' : ''}>${esc(tx(b.name))}</option>`).join('')}</select>
      <select id="sf-sort" aria-label="${T('Trier', 'Sort')}"><option value="">${T('Les plus demandés', 'Most popular')}</option><option value="asc" ${filt.sort === 'asc' ? 'selected' : ''}>${T('Prix croissant', 'Price: low to high')}</option><option value="desc" ${filt.sort === 'desc' ? 'selected' : ''}>${T('Prix décroissant', 'Price: high to low')}</option></select>
      <span id="sf-n"></span></div><div class="sf-grid" id="sf-grid"></div>`, { hero });
  wireShell();
  for (const [id, k] of [['sf-brand', 'brand'], ['sf-sort', 'sort']]) root.querySelector('#' + id).addEventListener('change', (e) => { filt[k] = e.target.value; drawGrid(); });
  drawGrid();
}
function drawGrid() {
  const cats = root.querySelector('#sf-cats'); const grid = root.querySelector('#sf-grid'); if (!grid) return;
  const cc = info.condition_counts || {};
  root.querySelector('#sf-conds').innerHTML = [`<button data-k="" class="${filt.cond ? '' : 'on'}"><b>${T('Tous les états', 'Any condition')}</b><small>${info.items.length} ${T('articles', 'items')}</small></button>`,
    ...CONDITION_KEYS.filter((k) => cc[k]).map((k) => `<button data-k="${k}" class="${filt.cond === k ? 'on' : ''}"><b>${esc(condLabel(k, lang))} <span class="sf-tag ${CONDITIONS[k].tone}" style="font-size:11px">${cc[k]}</span></b><small>${esc(CONDITIONS[k][`hint_${lang}`])}</small></button>`)].join('');
  root.querySelectorAll('#sf-conds button').forEach((b) => b.addEventListener('click', () => { filt.cond = b.dataset.k; drawGrid(); }));
  cats.innerHTML = [`<button data-c="" class="${filt.cat ? '' : 'on'}">${T('Tout', 'All')}<small>${info.items.length}</small></button>`, ...info.categories.map((c) => `<button data-c="${c.id}" class="${String(filt.cat) === String(c.id) ? 'on' : ''}">${esc(tx(c.name))}<small>${c.n}</small></button>`)].join('');
  cats.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { filt.cat = b.dataset.c; drawGrid(); }));
  const q = filt.q.trim().toLowerCase();
  let list = info.items.filter((i) => (!filt.cat || String(i.category_id) === String(filt.cat)) && (!filt.brand || i.brand === filt.brand) && (!filt.cond || i.condition === filt.cond)
    && (!q || `${i.name} ${enText(i.name)} ${i.brand} ${i.category} ${enText(i.category)}`.toLowerCase().includes(q)));
  if (filt.sort) list = list.slice().sort((a, b) => (filt.sort === 'asc' ? a.price - b.price : b.price - a.price));
  list = list.filter((i) => i.available > 0).concat(list.filter((i) => i.available <= 0));
  root.querySelector('#sf-n').textContent = `${list.length} ${T(list.length > 1 ? 'articles' : 'article', list.length > 1 ? 'items' : 'item')}`;
  grid.innerHTML = list.map(card).join('') || `<div class="sf-empty" style="grid-column:1/-1">${T('Aucun article ne correspond. Essayez une autre recherche.', 'Nothing matches. Try another search.')}</div>`;
}

// ---------- Product ----------
function conditionBox(it) {
  const c = CONDITIONS[it.condition] || {}; const defs = it.defects || [];
  const tone = it.condition === 'pieces' ? 'rd' : nDefects(it) ? 'w' : 'ok';
  const groups = Object.keys(DEFECT_GROUPS).map((g) => [g, defs.filter((k) => DEFECTS[k]?.g === g)]).filter(([, l]) => l.length);
  const li = (cls, icon, text) => `<li class="${cls}">${ic(icon)}<span>${esc(text)}</span></li>`;
  return `<div class="sf-cond ${tone}"><h3>${T('État', 'Condition')} : ${esc(condLabel(it.condition, lang))}${it.grade && ['occasion', 'reconditionne'].includes(it.condition) ? ` · ${esc(gradeLabel(it.grade, lang))}` : ''}</h3><p>${esc(c[`hint_${lang}`] || '')}</p>
    ${it.condition === 'pieces' ? `<ul>${li('rd', 'alert', T('Vendu pour pièces : l\'appareil ne fonctionne pas comme il faut. Idéal pour un réparateur ou pour récupérer des pièces.', 'Sold for parts: the device does not work properly. Ideal for repairers or to recover parts.'))}</ul>` : ''}
    ${groups.map(([g, l]) => `<h4>${esc(DEFECT_GROUPS[g][lang])}</h4><ul>${l.map((k) => li(g === 'box' ? 'w' : it.condition === 'pieces' ? 'rd' : 'w', g === 'box' ? 'minus' : 'alert', defectLabel(k, lang))).join('')}</ul>`).join('')}
    ${it.defects_note ? `<h4>${T('À savoir aussi', 'Also note')}</h4><ul>${li('w', 'alert', tx(it.defects_note))}</ul>` : ''}
    ${!nDefects(it) && it.condition !== 'pieces' ? `<ul>${li('ok', 'check', T('Aucun défaut constaté : tout a été testé et fonctionne.', 'No defects found: everything was tested and works.'))}</ul>` : ''}</div>`;
}
async function productPage(id) {
  let it;
  try { it = await call('GET', `/api/store/items/${id}`); } catch (e) { root.innerHTML = shell(`<div class="sf-empty"><b>${esc(e.message)}</b><p><a class="sf-btn" href="#boutique">${T('Voir les autres articles', 'See other items')}</a></p></div>`); wireShell(); return; }
  const off = pct(it); const s = info.shop; const name = tx(it.name);
  const related = info.items.filter((i) => i.category_id === it.category_id && i.id !== it.id && i.available > 0).slice(0, 4);
  const inCart = cart.get().find((l) => l.id === it.id)?.qty || 0;
  const canAdd = it.available > inCart;
  const desc = lang === 'en' ? (it.description_en || '') : it.description;
  root.innerHTML = shell(`<div class="sf-prodwrap"><button class="sf-back" id="sf-back">${ic('back')} ${T('Retour au catalogue', 'Back to catalogue')}</button>
    <div class="sf-prod"><div><div class="sf-gal" id="sf-gal">${(it.photos.length ? it.photos : ['']).map((p) => `<img src="${esc(p)}" alt="${esc(name)}">`).join('')}</div>${it.photos.length > 1 ? `<div class="sf-dots">${it.photos.map(() => '<i></i>').join('')}</div>` : ''}</div>
    <div class="sf-info"><div class="sf-tags">${condTag(it)}${it.brand ? `<span class="sf-tag">${esc(tx(it.brand))}</span>` : ''}${it.category ? `<span class="sf-tag">${esc(tx(it.category))}</span>` : ''}</div>
      <h1>${esc(name)}</h1><div class="sf-price"><b>${money(it.price)}</b>${off ? `<s>${T('Neuf', 'New')} : ${money(it.new_price)}</s><span class="sf-off">${T(`Vous économisez ${off} %`, `You save ${off}%`)}</span>` : ''}</div>
      <div class="sf-stock ${it.available > 3 ? 'ok' : ''}" style="margin-top:8px">${stockTxt(it.available)}</div>
      ${conditionBox(it)}
      <div class="sf-actions"><button class="sf-btn" id="sf-add" ${canAdd ? '' : 'disabled'}>${ic('cart')} ${it.available <= 0 ? T('Déjà vendu', 'Already sold') : canAdd ? T('Ajouter au panier', 'Add to cart') : T('Déjà dans votre panier', 'Already in your cart')}</button>
        <button class="sf-btn dark" id="sf-buy" ${it.available > 0 ? '' : 'disabled'}>${T('Acheter maintenant', 'Buy now')}</button></div>
      ${s.whatsapp ? `<a class="sf-btn wa full" style="margin-top:10px" target="_blank" rel="noopener" href="${waLink(T(`Bonjour, je suis intéressé(e) par « ${it.name} » à ${money(it.price)} vu sur votre boutique en ligne. Est-il toujours disponible ?`, `Hello, I am interested in "${name}" at ${money(it.price)} from your online store. Is it still available?`))}">${ic('wa')} ${T('Poser une question sur WhatsApp', 'Ask a question on WhatsApp')}</a>` : ''}
      <div class="sf-box">${it.warranty_months ? `<div class="sf-row">${ic('shield')}<span>${T(`<b>Garantie ${it.warranty_months} mois</b> en boutique, sur présentation du ticket.`, `<b>${it.warranty_months}-month warranty</b> in store, with your receipt.`)}</span></div>` : ''}
        ${it.origin ? `<div class="sf-row">${ic('plane')}<span>${T('Importé de', 'Imported from')} <b>${esc(tx(it.origin))}</b>, ${T('contrôlé dans notre atelier.', 'checked in our workshop.')}</span></div>` : ''}
        <div class="sf-row">${ic('truck')}<span>${T(`Livraison à ${esc(s.city)} : <b>${money(s.delivery_fee_city)}</b>, le jour et à l'heure que vous choisissez. Autres villes : ${money(s.delivery_fee_other)}. Retrait gratuit en boutique.`, `Delivery in ${esc(s.city)}: <b>${money(s.delivery_fee_city)}</b>, on the day and time you choose. Other cities: ${money(s.delivery_fee_other)}. Free pickup in store.`)}</span></div>
        <div class="sf-row">${ic('phone')}<span>${T('Paiement MTN MoMo, Orange Money', 'Pay with MTN MoMo, Orange Money')}${s.cod ? T(' ou à la livraison', ' or on delivery') : ''}.</span></div></div>
      ${it.specs.length ? `<div class="sf-box"><h3>${T('Caractéristiques', 'Specifications')}</h3><table class="sf-specs">${it.specs.map(([k, v]) => `<tr><td>${esc(tx(k))}</td><td>${esc(tx(v))}</td></tr>`).join('')}</table></div>` : ''}
      ${desc ? `<div class="sf-box"><h3>${T('L\'avis de notre technicien', 'Our technician\'s notes')}</h3><p style="margin:0">${esc(desc)}</p></div>` : ''}</div></div>
    ${related.length ? `<h2 class="sf-h2">${T('Dans la même catégorie', 'In the same category')}</h2><div class="sf-grid">${related.map(card).join('')}</div>` : ''}
    <div class="sf-sticky"><div style="align-self:center"><b>${money(it.price)}</b></div><button class="sf-btn" id="sf-add2" ${canAdd ? '' : 'disabled'}>${canAdd ? T('Ajouter au panier', 'Add to cart') : it.available <= 0 ? T('Vendu', 'Sold') : T('Dans le panier', 'In cart')}</button></div></div>`);
  wireShell(); window.scrollTo(0, 0);
  root.querySelector('#sf-back').onclick = () => (history.length > 1 ? history.back() : go('#boutique'));
  const add = (then) => {
    const c = cart.get(); const l = c.find((x) => x.id === it.id);
    if (l) { if (l.qty < it.available) l.qty++; } else c.push({ id: it.id, qty: 1, name: it.name, price: it.price, photo: it.photos[0] || '' });
    cart.set(c);
    if (then) go('#boutique/panier'); else { toast(T('Ajouté au panier', 'Added to cart')); productPage(id); }
  };
  root.querySelector('#sf-add').onclick = () => add(false);
  root.querySelector('#sf-add2').onclick = () => add(false);
  root.querySelector('#sf-buy').onclick = () => (inCart ? go('#boutique/panier') : add(true));
}

// ---------- Cart and checkout ----------
const AREAS = ['Akwa', 'Bonanjo', 'Bonapriso', 'Bali', 'Deïdo', 'Bonabéri', 'Bonamoussadi', 'Makepe', 'Kotto', 'Logpom', 'Logbessou', 'Ndokotti', 'Bépanda', 'Ndogbong', 'Cité des Palmiers', 'New Bell', 'Nyalla', 'Yassa', 'Japoma', 'PK 8', 'PK 14', 'Village', 'Mboppi', 'Bonadibong'];
/** Days the customer can pick, in Douala time (UTC+1). */
function deliveryDays() {
  const dl = new Date(Date.now() + 3600e3); const hour = dl.getUTCHours() + dl.getUTCMinutes() / 60;
  const out = [];
  for (let k = hour >= 18 ? 1 : 0; out.length < 8; k++) {
    const d = new Date(dl.getTime() + k * 864e5); const iso = d.toISOString().slice(0, 10);
    if (d.getUTCDay() === 0) continue; // closed on Sunday
    const label = k === 0 ? T('Aujourd\'hui', 'Today') : k === 1 ? T('Demain', 'Tomorrow') : d.toLocaleDateString(loc(), { weekday: 'short', timeZone: 'UTC' });
    out.push({ iso, label, sub: d.toLocaleDateString(loc(), { day: 'numeric', month: 'short', timeZone: 'UTC' }), today: k === 0 });
  }
  return out;
}
function timeOptions(day) {
  const dl = new Date(Date.now() + 3600e3); const earliest = day?.today ? dl.getUTCHours() + dl.getUTCMinutes() / 60 + 1.5 : 0;
  const out = [];
  for (let h = 8; h <= 19.5; h += 0.5) if (h >= earliest) out.push(`${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`);
  return out;
}
const fmtTime = (t) => (lang === 'en' ? t : t.replace(':', ' h '));
const fmtDay = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

function cartPage() {
  const s = info.shop; const byId = Object.fromEntries(info.items.map((i) => [i.id, i]));
  let c = cart.get().filter((l) => byId[l.id] && byId[l.id].available > 0).map((l) => ({ ...l, qty: Math.min(l.qty, byId[l.id].available), price: byId[l.id].price }));
  cart.set(c);
  if (!c.length) { root.innerHTML = shell(`<div class="sf-empty"><h2>${T('Votre panier est vide', 'Your cart is empty')}</h2><p>${T('Parcourez nos téléphones, ordinateurs et consoles.', 'Browse our phones, computers and consoles.')}</p><a class="sf-btn" href="#boutique">${T('Voir le catalogue', 'See the catalogue')}</a></div>`); wireShell(); return; }
  const saved = ls.get('tk:store:me', {});
  const days = deliveryDays(); let day = days[0]; let geo = null;
  root.innerHTML = shell(`<button class="sf-back" onclick="location.hash='#boutique'">${ic('back')} ${T('Continuer mes achats', 'Continue shopping')}</button><h1 style="margin:0 0 14px;font-size:28px">${T('Votre commande', 'Your order')}</h1>
    <div class="sf-cart"><div><div id="sf-lines"></div>
      <form class="sf-form sf-box" id="sf-f" novalidate><h3>${T('Vos coordonnées', 'Your details')}</h3>
        <label>${T('Nom et prénom', 'Full name')}<input name="name" required autocomplete="name" value="${esc(saved.name || '')}"></label>
        <label>${T('Téléphone (pour la livraison et le paiement)', 'Phone (for delivery and payment)')}<input name="phone" type="tel" required inputmode="tel" placeholder="6 77 12 34 56" value="${esc(saved.phone || '')}"></label>
        <h3 style="margin-top:6px">${T('Livraison', 'Delivery')}</h3><div class="sf-opts">
          <label class="sf-opt"><input type="radio" name="delivery" value="city" checked><span><b>${T(`Livraison à ${esc(s.city)}`, `Delivery in ${esc(s.city)}`)}</b><small>${T('À l\'adresse, au jour et à l\'heure que vous choisissez', 'To your place, on the day and time you choose')}</small></span><em>${money(s.delivery_fee_city)}</em></label>
          <label class="sf-opt"><input type="radio" name="delivery" value="pickup"><span><b>${T('Retrait en boutique', 'Pick up in store')}</b><small>${esc(s.pickup_address || s.address || '')}</small></span><em>${T('Gratuit', 'Free')}</em></label>
          <label class="sf-opt"><input type="radio" name="delivery" value="other"><span><b>${T('Autre ville', 'Another city')}</b><small>${T('Expédition par agence de voyage', 'Sent by bus agency')}</small></span><em>${money(s.delivery_fee_other)}</em></label></div>
        <div id="sf-addr" style="display:grid;gap:12px">
          <div class="sf-2"><label id="sf-cityl" hidden>${T('Ville', 'City')}<input name="city" value="${esc(saved.city && saved.city !== s.city ? saved.city : '')}" placeholder="Yaoundé, Bafoussam…"></label>
            <label>${T('Quartier', 'Area')}<input name="area" list="sf-areas" value="${esc(saved.area || '')}" placeholder="Bonamoussadi, Akwa, Makepe…" autocomplete="address-level3"></label></div>
          <datalist id="sf-areas">${AREAS.map((a) => `<option value="${esc(a)}">`).join('')}</datalist>
          <label>${T('Repère pour le livreur', 'Landmark for the driver')}<textarea name="landmark" rows="2" placeholder="${T('Ex. : face à la boulangerie, portail bleu, 2e étage', 'E.g. opposite the bakery, blue gate, 2nd floor')}">${esc(saved.landmark || '')}</textarea></label>
          <div class="sf-geo"><button type="button" class="sf-btn alt" id="sf-geo">${ic('pin')} ${T('Partager ma position', 'Share my location')}</button><small id="sf-geo-t">${T('Le livreur vous trouve sans vous appeler dix fois.', 'The driver finds you without calling ten times.')}</small></div></div>
        <h3 style="margin-top:6px" id="sf-whenh">${T('Quand voulez-vous être livré ?', 'When do you want it delivered?')}</h3>
        <div class="sf-days" id="sf-days">${days.map((d, i) => `<button type="button" data-d="${i}" class="${i ? '' : 'on'}"><b>${esc(d.label)}</b><small>${esc(d.sub)}</small></button>`).join('')}</div>
        <label>${T('Heure', 'Time')}<select name="wanted_time" id="sf-time"></select></label>
        <h3 style="margin-top:6px">${T('Paiement', 'Payment')}</h3><div class="sf-opts">
          ${s.momo.mtn_momo ? `<label class="sf-opt"><input type="radio" name="payment_method" value="mtn_momo" checked><span><b>MTN Mobile Money</b><small>${T('Vous confirmez avec votre code secret sur votre téléphone', 'You confirm with your PIN on your phone')}</small></span></label>` : ''}
          ${s.momo.orange_money ? `<label class="sf-opt"><input type="radio" name="payment_method" value="orange_money" ${s.momo.mtn_momo ? '' : 'checked'}><span><b>Orange Money</b><small>${T('Vous confirmez avec votre code secret sur votre téléphone', 'You confirm with your PIN on your phone')}</small></span></label>` : ''}
          ${s.cod ? `<label class="sf-opt"><input type="radio" name="payment_method" value="cod" ${s.momo.mtn_momo || s.momo.orange_money ? '' : 'checked'}><span><b>${T('Payer à la livraison ou au retrait', 'Pay on delivery or pickup')}</b><small>${T('En espèces ou Mobile Money, quand vous recevez l\'appareil', 'Cash or Mobile Money, when you receive the device')}</small></span></label>` : ''}</div>
        <label>${T('Message pour la boutique (facultatif)', 'Message for the shop (optional)')}<textarea name="note" rows="2" placeholder="${T('Couleur, question…', 'Colour, question…')}"></textarea></label>
        <p class="sf-err" id="sf-err" hidden></p></form></div>
      <aside class="sf-sum" id="sf-sum"></aside></div>`);
  wireShell();
  const f = root.querySelector('#sf-f');
  const drawTimes = () => {
    const sel = root.querySelector('#sf-time'); const cur = sel.value; const opts = timeOptions(day);
    sel.innerHTML = opts.map((t) => `<option value="${t}" ${t === cur ? 'selected' : ''}>${fmtTime(t)}</option>`).join('');
    if (!opts.includes(cur)) sel.value = opts.includes('10:00') ? '10:00' : opts[0];
  };
  root.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { day = days[Number(b.dataset.d)]; root.querySelectorAll('[data-d]').forEach((x) => x.classList.toggle('on', x === b)); drawTimes(); draw(); }));
  drawTimes();
  root.querySelector('#sf-geo').onclick = () => {
    const t = root.querySelector('#sf-geo-t');
    if (!navigator.geolocation) { t.textContent = T('Votre téléphone ne partage pas la position : décrivez le repère.', 'Your phone cannot share its location: describe a landmark.'); return; }
    t.textContent = T('Recherche de votre position…', 'Finding your location…');
    navigator.geolocation.getCurrentPosition((p) => { geo = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }; t.innerHTML = `<span class="ok">${ic('check')} ${T('Position enregistrée', 'Location saved')}</span> (± ${Math.round(p.coords.accuracy)} m)`; },
      () => { t.textContent = T('Position non disponible : décrivez bien le repère, le livreur vous appellera.', 'Location not available: describe the landmark, the driver will call you.'); }, { enableHighAccuracy: true, timeout: 12000 });
  };
  const draw = () => {
    root.querySelector('#sf-lines').innerHTML = c.map((l) => `<div class="sf-line"><img src="${esc(l.photo)}" alt=""><div class="t"><b>${esc(tx(l.name))}</b>${money(l.price)}${byId[l.id] ? `<div>${condTag(byId[l.id])}</div>` : ''}</div>
      <div class="sf-qty"><button type="button" data-m="${l.id}" aria-label="${T('Moins', 'Less')}">${ic(l.qty > 1 ? 'minus' : 'trash')}</button><b style="min-width:22px;text-align:center">${l.qty}</b><button type="button" data-p="${l.id}" aria-label="${T('Plus', 'More')}" ${l.qty >= byId[l.id].available ? 'disabled' : ''}>${ic('plus')}</button></div></div>`).join('');
    const sub = c.reduce((t, l) => t + l.qty * l.price, 0); const d = f.delivery.value; const fee = d === 'pickup' ? 0 : d === 'city' ? s.delivery_fee_city : s.delivery_fee_other;
    root.querySelector('#sf-addr').hidden = d === 'pickup';
    root.querySelector('#sf-cityl').hidden = d !== 'other';
    root.querySelector('#sf-whenh').textContent = d === 'pickup' ? T('Quand passez-vous en boutique ?', 'When will you come to the shop?') : d === 'other' ? T('Quand voulez-vous l\'expédition ?', 'When should we send it?') : T('Quand voulez-vous être livré ?', 'When do you want it delivered?');
    const pm = f.payment_method.value; const t = f.wanted_time.value;
    root.querySelector('#sf-sum').innerHTML = `<h3 style="margin:0 0 8px">${T('Récapitulatif', 'Summary')}</h3><div><span>${T('Articles', 'Items')} (${c.reduce((n, l) => n + l.qty, 0)})</span><b>${money(sub)}</b></div><div><span>${T('Livraison', 'Delivery')}</span><b>${fee ? money(fee) : T('Gratuit', 'Free')}</b></div>
      <div><span>${d === 'pickup' ? T('Retrait', 'Pickup') : T('Livraison', 'Delivery')}</span><b style="text-align:right">${esc(day.label)} ${esc(day.sub)}${t ? `, ${fmtTime(t)}` : ''}</b></div>
      <div class="tot"><span>Total</span><span>${money(sub + fee)}</span></div>
      <button class="sf-btn full" id="sf-go" style="margin-top:12px">${pm === 'cod' ? T('Valider ma commande', 'Place my order') : T('Commander et payer', 'Order and pay')} · ${money(sub + fee)}</button>
      <p style="font-size:13px;color:var(--mut);margin:10px 0 0">${pm === 'cod' ? T('Vous payez à la réception. La boutique vous appelle pour confirmer.', 'You pay on receipt. The shop calls you to confirm.') : T('Après validation, vous recevez la demande de paiement sur votre téléphone.', 'After you confirm, you get the payment request on your phone.')} ${T('L\'article est réservé pour vous dès la commande.', 'The item is reserved for you as soon as you order.')}</p>`;
    root.querySelector('#sf-go').onclick = submit;
    root.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { const l = c.find((x) => x.id === Number(b.dataset.m)); l.qty--; c = c.filter((x) => x.qty > 0); cart.set(c); if (!c.length) cartPage(); else draw(); }));
    root.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { const l = c.find((x) => x.id === Number(b.dataset.p)); if (l.qty < byId[l.id].available) l.qty++; cart.set(c); draw(); }));
  };
  f.addEventListener('change', (e) => { if (e.target.type === 'radio' || e.target.name === 'wanted_time') draw(); });
  const submit = async () => {
    const err = root.querySelector('#sf-err'); err.hidden = true;
    const v = Object.fromEntries(new FormData(f));
    const fail = (m) => { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    if (!v.name.trim()) return fail(T('Indiquez votre nom.', 'Enter your name.'));
    if (v.phone.replace(/\D/g, '').length < 9) return fail(T('Indiquez un numéro de téléphone valide, par exemple 6 77 12 34 56.', 'Enter a valid phone number, for example 6 77 12 34 56.'));
    if (v.delivery !== 'pickup' && !String(v.area || '').trim() && !String(v.landmark || '').trim()) return fail(T('Indiquez votre quartier et un repère pour la livraison.', 'Enter your area and a landmark for delivery.'));
    if (v.delivery === 'other' && !String(v.city || '').trim()) return fail(T('Indiquez la ville de livraison.', 'Enter the delivery city.'));
    const btn = root.querySelector('#sf-go'); btn.disabled = true; btn.textContent = T('Envoi de la commande…', 'Sending your order…');
    try {
      const o = await call('POST', '/api/store/orders', { ...v, city: v.delivery === 'other' ? v.city : s.city, wanted_date: day.iso, lang, ...(geo && v.delivery !== 'pickup' ? geo : {}), lines: c.map((l) => ({ product_id: l.id, qty: l.qty })) });
      ls.set('tk:store:me', { name: v.name, phone: v.phone, city: v.city, area: v.area, landmark: v.landmark });
      const mine = ls.get('tk:store:orders', []); mine.unshift(o.token); ls.set('tk:store:orders', mine.slice(0, 20));
      cart.set([]);
      info = await call('GET', '/api/store/info');
      go(`#boutique/commande/${o.token}`);
    } catch (e) { btn.disabled = false; fail(e.message); draw(); }
  };
  draw();
}

// ---------- Order tracking and Mobile Money payment ----------
async function orderPage(token) {
  const STEPS = [['new', T('Reçue', 'Received')], ['confirmed', T('Confirmée', 'Confirmed')], ['shipped', T('En route', 'On the way')], ['delivered', T('Livrée', 'Delivered')]];
  let o;
  try { o = await call('GET', `/api/store/orders/${encodeURIComponent(token)}`); } catch (e) { root.innerHTML = shell(`<div class="sf-empty"><b>${esc(e.message)}</b></div>`); wireShell(); return; }
  const idx = STEPS.findIndex(([k]) => k === o.status);
  const momo = o.payment_method !== 'cod';
  const provider = o.payment_method === 'orange_money' ? 'Orange Money' : 'MTN MoMo';
  const payBox = !momo ? `<div class="sf-box"><h3>${o.delivery === 'pickup' ? T('Paiement à la boutique', 'Pay at the shop') : T('Paiement à la livraison', 'Pay on delivery')}</h3><p style="margin:0">${T('Vous payez', 'You pay')} <b>${money(o.total)}</b> ${T('en espèces ou Mobile Money', 'in cash or Mobile Money')} ${o.delivery === 'pickup' ? T('au retrait', 'at pickup') : T('au livreur', 'to the driver')}.</p></div>`
    : o.payment_status === 'paid' ? `<div class="sf-okbox"><b>${T('Paiement reçu', 'Payment received')} · ${money(o.total)}</b><br>${provider}${o.momo_tx ? ` · transaction ${esc(o.momo_tx)}` : ''}</div>`
      : `<div class="sf-box" id="sf-pay"><h3>${T('Payer avec', 'Pay with')} ${provider}</h3>
        ${o.payment_status === 'pending' ? `<p style="margin:0 0 10px">${T(`<b>Regardez votre téléphone</b> : confirmez le paiement de ${money(o.total)} avec votre code secret ${provider}.`, `<b>Check your phone</b>: confirm the payment of ${money(o.total)} with your ${provider} PIN.`)}</p><p class="sf-stock">${T('En attente de votre confirmation…', 'Waiting for your confirmation…')}</p>`
          : `${o.payment_status === 'failed' ? `<p class="sf-err">${T('Le paiement n\'a pas abouti. Vous pouvez réessayer.', 'The payment did not go through. You can try again.')}</p>` : ''}<form class="sf-form" id="sf-pf"><label>${T('Numéro', 'Number')} ${provider}<input name="phone" type="tel" inputmode="tel" value="${esc(o.phone.replace(/^237/, ''))}"></label>
            <button class="sf-btn full">${T('Recevoir la demande de paiement', 'Get the payment request')} · ${money(o.total)}</button></form>`}
        ${info.shop.momo.demo ? `<p class="sf-note" style="margin:10px 0 0">${T('Démonstration : aucun argent n\'est prélevé, le paiement est confirmé automatiquement après 5 secondes.', 'Demo: no money is taken, the payment is confirmed automatically after 5 seconds.')}</p>` : ''}</div>`;
  const when = o.wanted_date ? `${fmtDay(o.wanted_date)}${o.wanted_time ? `, ${fmtTime(o.wanted_time)}` : ''}` : '';
  const place = o.delivery === 'pickup' ? esc(o.shop.pickup_address || '') + ((lang === 'en' && o.shop.hours_en) || o.shop.hours ? `<br>${esc((lang === 'en' && o.shop.hours_en) || o.shop.hours)}` : '')
    : `${esc([o.area, o.delivery === 'other' ? o.city : ''].filter(Boolean).join(', ') || o.address)}${o.landmark ? `<br>${esc(o.landmark)}` : ''}${o.lat != null ? `<br><small style="color:var(--ok);font-weight:700">${T('Position GPS partagée avec le livreur', 'GPS location shared with the driver')}</small>` : ''}`;
  root.innerHTML = shell(`<div style="max-width:760px;margin:0 auto">
    <div class="sf-okbox" style="background:var(--a2);color:var(--n)"><b style="font-size:20px">${o.status === 'cancelled' ? T('Commande annulée', 'Order cancelled') : T('Merci, votre commande est enregistrée !', 'Thank you, your order is placed!')}</b><br>${T('Commande', 'Order')} <b>${esc(o.number)}</b> · ${esc(o.name)} · ${new Date(o.created_at).toLocaleString(loc(), { dateStyle: 'medium', timeStyle: 'short' })}</div>
    ${o.status !== 'cancelled' ? `<div class="sf-steps">${STEPS.map(([k, l], i) => `<div class="${i <= idx ? 'on' : ''}"><i></i>${o.delivery === 'pickup' && k === 'shipped' ? T('Prête', 'Ready') : l}</div>`).join('')}</div>` : ''}
    ${o.status !== 'cancelled' ? payBox : ''}
    <div class="sf-box"><h3>${o.delivery === 'pickup' ? T('Retrait en boutique', 'Pickup in store') : T('Livraison', 'Delivery')}</h3>${when ? `<p style="margin:0 0 6px"><b>${esc(when.charAt(0).toUpperCase() + when.slice(1))}</b></p>` : ''}<p style="margin:0">${place}</p></div>
    <div class="sf-box"><h3>${T('Vos articles', 'Your items')}</h3>${o.lines.map((l) => `<div class="sf-line" style="border:0;padding:6px 0;margin:0"><img src="${esc(l.photo)}" alt=""><div class="t"><b>${esc(tx(l.description))}</b>${l.qty} × ${money(l.unit_price)}</div><b>${money(l.total)}</b></div>`).join('')}
      <div class="sf-sum" style="position:static;border:0;padding:8px 0 0"><div><span>${T('Livraison', 'Delivery')}</span><b>${o.delivery_fee ? money(o.delivery_fee) : T('Gratuit', 'Free')}</b></div><div class="tot"><span>Total</span><span>${money(o.total)}</span></div></div></div>
    ${o.shop.whatsapp ? `<a class="sf-btn wa full" style="margin-top:14px" target="_blank" rel="noopener" href="${waLink(T(`Bonjour, au sujet de ma commande ${o.number} (${o.name}).`, `Hello, about my order ${o.number} (${o.name}).`))}">${ic('wa')} ${T('Une question ? Écrivez-nous sur WhatsApp', 'A question? Message us on WhatsApp')}</a>` : ''}
    <p style="text-align:center;margin-top:18px"><a class="sf-btn alt" href="#boutique">${T('Retour à la boutique', 'Back to the store')}</a></p></div>`);
  wireShell(); window.scrollTo(0, 0);
  root.querySelector('#sf-pf')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; b.textContent = T('Envoi de la demande…', 'Sending the request…');
    try { await call('POST', `/api/store/orders/${encodeURIComponent(token)}/pay`, { provider: o.payment_method, phone: e.target.phone.value }); orderPage(token); }
    catch (err) { b.disabled = false; b.textContent = T('Réessayer', 'Try again'); toast(err.message); }
  });
  if (o.payment_status === 'pending') poll = setInterval(async () => { try { const x = await call('GET', `/api/store/orders/${encodeURIComponent(token)}/pay`); if (!here()) return unmount(); if (x.payment_status !== 'pending') { clearInterval(poll); orderPage(token); } } catch {} }, 2000);
  else if (!['delivered', 'cancelled'].includes(o.status)) poll = setInterval(async () => { try { const x = await call('GET', `/api/store/orders/${encodeURIComponent(token)}`); if (!here()) return unmount(); if (x.status !== o.status || x.payment_status !== o.payment_status) orderPage(token); } catch {} }, 15000);
}
