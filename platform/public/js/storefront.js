// The shop's public online store, marketplace style: catalogue menu, filters,
// favourites, customer accounts (phone number + SMS code), reviews, questions
// and price offers, promotions with countdowns, cart, checkout with delivery
// place and time, MTN MoMo / Orange Money / payment on delivery, order tracking.
// French and English. Opens at /boutique (or #boutique). Stock is shared with the till.
import { CONDITIONS, CONDITION_KEYS, DEFECTS, DEFECT_GROUPS, condLabel, gradeLabel, defectLabel, enText } from './eshop-terms.js';
import { voiceCall } from './call.js';

const CART_KEY = 'tk:store:cart';
const TOKEN_KEY = 'tk:store:token';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };
const qsShop = () => { const m = location.search.match(/[?&]shop=(\d+)/); return m ? `?shop=${m[1]}` : ''; };
async function call(method, path, body) {
  const sep = path.includes('?') ? '&' : '?'; const q = qsShop(); const token = ls.get(TOKEN_KEY, '');
  const res = await fetch(path + (q ? sep + q.slice(1) : ''), { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { 'X-Store-Token': token } : {}) }, body: body ? JSON.stringify({ lang, ...body }) : undefined });
  const data = await res.json().catch(() => null);
  if (!res.ok) { const e = new Error(data?.message || T('Le service ne répond pas, réessayez.', 'The service is not responding, try again.')); e.status = res.status; throw e; }
  return data;
}

// ---------- Icons ----------
const ICON = {
  cart: 'M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20 8H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2-4.3-4.3', check: 'M20 6 9 17l-5-5', shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  plane: 'M2 16l20-7-20-7 4 7-4 7zm4-7h8', truck: 'M3 6h11v10H3zM14 9h4l3 3v4h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  phone: 'M7 2h10v20H7zM11 18h2', back: 'M15 18l-6-6 6-6', next: 'M9 18l6-6-6-6', x: 'M18 6 6 18M6 6l12 12', wa: 'M3 21l1.6-4.8A9 9 0 1 1 8 19.6zM9 8c0 4 3 7 7 7l1.5-1.5-2.5-1-1 1c-1.5-.5-2.5-1.5-3-3l1-1-1-2.5z',
  minus: 'M5 12h14', plus: 'M12 5v14M5 12h14', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  alert: 'M12 3 2 20h20zM12 10v4M12 17h.01', globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z',
  pin: 'M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  heart: 'M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5C19 15.6 12 20 12 20z', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10', menu: 'M4 6h16M4 12h16M4 18h16', home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1-4.4-4.3 6.1-.9z',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z', tag: 'M3 12V3h9l9 9-9 9zM7.5 7.5h.01', chat: 'M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z',
  filter: 'M3 5h18l-7 8v6l-4 2v-8z', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', refresh: 'M20 11a8 8 0 0 0-14.9-3M4 5v3h3M4 13a8 8 0 0 0 14.9 3M20 19v-3h-3',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', logout: 'M15 4h4v16h-4M10 17l5-5-5-5M15 12H3', copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  c_phone: 'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2', c_laptop: 'M5 5h14v10H5zM2 19h20l-2-4H4z',
  c_desktop: 'M3 4h13v10H3zM7 18h5M9.5 14v4M18 4h3v16h-3zM19.5 8h.01', c_tablet: 'M5 2h14v20H5zM11 18h2', c_tv: 'M2 5h20v12H2zM8 21h8M12 17v4',
  c_monitor: 'M3 4h18v12H3zM12 16v4M8 20h8', c_printer: 'M6 9V3h12v6M6 17H4v-7h16v7h-2M7 14h10v7H7z', c_projector: 'M2 8h20v9H2zM15.5 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5 11h4M6 17v2M18 17v2',
  c_cinema: 'M3 9h12v6H3zM18 5h3v14h-3zM19.5 9a.5.5 0 1 0 0 1M19.5 14.5a1.5 1.5 0 1 0 0-3', c_mic: 'M12 15a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v7a3 3 0 0 0 3 3zM6 11a6 6 0 0 0 12 0M12 17v4M8 21h8',
  c_router: 'M3 13h18v6H3zM7 16h.01M11 16h.01M7 13l-2-6M17 13l2-6M9 9a4 4 0 0 1 6 0', c_ap: 'M4 12a8 3 0 1 0 16 0 8 3 0 1 0-16 0zM4 12v2c0 1.7 3.6 3 8 3s8-1.3 8-3v-2M12 12h.01',
  c_switch: 'M2 8h20v8H2zM5 11h2v2H5zM9 11h2v2H9zM13 11h2v2h-2zM17 11h2v2h-2z', c_console: 'M6 9h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 0 1 2 14v-1a4 4 0 0 1 4-4zM7 11v3M5.5 12.5h3M16 12h.01M18 13h.01',
  c_audio: 'M4 13a8 8 0 0 1 16 0v5a2 2 0 0 1-2 2h-1v-6h3M4 14h3v6H6a2 2 0 0 1-2-2z', c_watch: 'M8 6h8v12H8zM9 2h6v4M9 22h6v-4', c_acc: 'M9 3v5M15 3v5M7 8h10v4a5 5 0 0 1-10 0zM12 17v4',
  c_ups: 'M5 3h14v18H5zM9 7h6M13 11l-3 4h4l-3 4', c_camera: 'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', c_parts: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z',
};
const ic = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[n] || ICON.grid}"/></svg>`;
const icS = (n, style) => ic(n).replace('<svg class=""', `<svg style="${style}"`);
const CAT_ICONS = [[/micro/i, 'c_mic'], [/smartphone|t[ée]l[ée]phone|mobile/i, 'c_phone'], [/portable|laptop|notebook/i, 'c_laptop'], [/bureau|desktop|unit[ée] centrale|tour/i, 'c_desktop'], [/tablet/i, 'c_tablet'],
  [/t[ée]l[ée]vis|tv/i, 'c_tv'], [/[ée]cran|moniteur|monitor/i, 'c_monitor'], [/imprim|printer|scanner/i, 'c_printer'], [/projec/i, 'c_projector'], [/cin[ée]ma|barre de son|soundbar/i, 'c_cinema'],
  [/micro/i, 'c_mic'], [/routeur|router|modem/i, 'c_router'], [/point.*acc[eè]s|access point|wi-?fi/i, 'c_ap'], [/switch|commutateur/i, 'c_switch'], [/console|jeu/i, 'c_console'],
  [/audio|casque|enceinte|son/i, 'c_audio'], [/montre|watch/i, 'c_watch'], [/onduleur|ups|[ée]nergie/i, 'c_ups'], [/cam[ée]ra|photo|surveillance/i, 'c_camera'], [/pi[eè]ce|parts/i, 'c_parts'], [/accessoire/i, 'c_acc']];
const catIcon = (name) => (CAT_ICONS.find(([rx]) => rx.test(name || '')) || [0, 'grid'])[1];

// ---------- Language and formats ----------
let lang = (() => { try { return localStorage.getItem('tk:lang') || ((navigator.language || '').startsWith('en') ? 'en' : 'fr'); } catch { return 'fr'; } })();
const T = (fr, en) => (lang === 'en' ? en : fr);
const tx = (s) => (lang === 'en' ? enText(s) : s);
const num = (n) => Math.round(Number(n) || 0).toLocaleString(lang === 'en' ? 'en-US' : 'fr-FR').replace(/\u202f|\u00a0/g, ' ');
const money = (n) => `${num(n)} FCFA`;
const loc = () => (lang === 'en' ? 'en-GB' : 'fr-FR');
const rnum = (r) => String(r).replace('.', lang === 'en' ? '.' : ',');

// ---------- Styles ----------
const CSS = `
.mk{--ink:#0f172a;--mut:#64748b;--line:#e5e7eb;--bg:#f3f4f6;--p:#ffd60a;--p2:#fff7cc;--pd:#f5c400;--pt:#111827;--pa:#111827;--o:#f26b1d;--o2:#fff1e8;--ok:#0f8a5f;--ok2:#e6f6ef;--warn:#b45309;--bad:#dc2626;--bad2:#fdecec;--gold:#f5a524;--r:16px;
  font:15px/1.45 'Hanken Grotesk',system-ui,-apple-system,sans-serif;color:var(--ink);background:var(--bg);min-height:100vh;overflow-x:clip}
.mk *{box-sizing:border-box;min-width:0}.mk a{color:inherit;text-decoration:none}.mk button{font:inherit;cursor:pointer;color:inherit}.mk svg{width:20px;height:20px;flex:none}
.mk-util{background:#0f172a;color:#cbd5e1;font-size:13px}.mk-util>div{max-width:1320px;margin:0 auto;padding:6px 16px;display:flex;gap:18px;align-items:center;overflow-x:auto;white-space:nowrap}
.mk-util>div>span,.mk-util>div>a{display:flex;gap:6px;align-items:center}.mk-util b{color:#fff;font-weight:600}.mk-util .sp{margin-left:auto}.mk-util button{background:none;border:0;color:#fff !important;display:flex;gap:6px;align-items:center;padding:2px 0;font-weight:600}.mk-util svg{width:15px;height:15px}
.mk-top{position:sticky;top:0;z-index:30;background:#fff;box-shadow:0 1px 0 var(--line)}
.mk-bar{max-width:1320px;margin:0 auto;display:flex;align-items:center;gap:14px;padding:12px 16px}
.mk-logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:18px;line-height:1.05;flex:none;max-width:250px}
.mk-logo i{width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#ffe14d,#ffc400);color:#111827;display:grid;place-items:center;font-style:normal;font-size:19px;flex:none}
.mk-logo small{display:block;font-weight:500;font-size:12px;color:var(--mut);margin-top:2px}
.mk-catbtn{display:flex;gap:8px;align-items:center;background:var(--p);color:var(--pt) !important;border:0;border-radius:12px;padding:0 16px;height:46px;font-weight:700;flex:none}.mk-catbtn:hover{background:var(--pd)}
.mk-search{flex:1;display:flex;height:46px;border:2px solid var(--p);border-radius:12px;overflow:hidden;background:#fff}
.mk-search input{flex:1;border:0;padding:0 14px;font:inherit;font-size:16px;outline:none;color:var(--ink);background:none}
.mk-search button{border:0;background:var(--p);color:var(--pt) !important;padding:0 18px;display:grid;place-items:center}
.mk-icons{display:flex;gap:2px;flex:none}
.mk-ib{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:12px;color:var(--ink);padding:4px 8px;border-radius:10px;min-width:64px;max-width:90px;text-align:center;line-height:1.15}
.mk-ib span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.mk-ib:hover{background:var(--bg)}.mk-ib svg{width:24px;height:24px}
.mk-ib b{position:absolute;top:-2px;right:10px;background:var(--o);color:#fff;border-radius:99px;min-width:19px;height:19px;font-size:11px;display:grid;place-items:center;padding:0 5px}
.mk-mega{position:absolute;left:0;right:0;top:100%;background:#fff;box-shadow:0 20px 40px rgba(15,23,42,.15);border-top:1px solid var(--line)}
.mk-mega>div{max-width:1320px;margin:0 auto;padding:18px 16px 22px;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px}
.mk-mega a{display:flex;gap:12px;align-items:center;padding:10px 12px;border-radius:12px;font-weight:600}.mk-mega a:hover{background:var(--p2);color:var(--pa)}
.mk-mega a span{width:40px;height:40px;border-radius:12px;background:var(--bg);display:grid;place-items:center;color:var(--pa);flex:none}.mk-mega small{display:block;color:var(--mut);font-weight:500}
.mk-main{max-width:1320px;margin:0 auto;padding:18px 16px 70px}
.mk-hero{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:14px;margin-bottom:22px}
.mk-slides{position:relative;border-radius:22px;overflow:hidden;min-height:310px;background:#111}
.mk-slide{position:absolute;inset:0;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);align-items:center;gap:10px;padding:28px 34px 40px;color:#fff !important;opacity:0;transition:opacity .5s;pointer-events:none}
.mk-slide.on{opacity:1;pointer-events:auto}.mk-slide h2{font-size:clamp(22px,2.8vw,36px);line-height:1.08;margin:8px 0 10px;font-weight:800}.mk-slide p{margin:0 0 16px;opacity:.95;max-width:44ch}
.mk-slide img{width:100%;max-height:250px;object-fit:contain;filter:drop-shadow(0 20px 30px rgba(0,0,0,.35))}
.mk-slide .k{display:inline-flex;gap:6px;align-items:center;background:rgba(255,255,255,.18);border-radius:99px;padding:4px 12px;font-weight:700;font-size:13px}
.mk-slide .mk-cd i{background:rgba(0,0,0,.35)}
.mk-dots{position:absolute;bottom:14px;left:34px;display:flex;gap:6px}.mk-dots button{width:26px;height:5px;border-radius:99px;border:0;background:rgba(255,255,255,.4);padding:0}.mk-dots button.on{background:#fff}
.mk-side{display:grid;gap:14px}.mk-tile{border-radius:22px;padding:18px 20px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;min-height:148px;position:relative;overflow:hidden}
.mk-tile h3{margin:0 0 4px;font-size:19px;max-width:65%}.mk-tile p{margin:0;font-size:14px;opacity:.85;max-width:62%}.mk-tile img{position:absolute;right:-4px;bottom:-6px;width:42%;max-width:130px;aspect-ratio:1;object-fit:contain}
.mk-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:12px;padding:0 18px;height:46px;font-weight:700;background:var(--p);color:var(--pt) !important;font-size:15px;white-space:nowrap}
.mk-btn:hover{filter:brightness(.93)}.mk-btn.o{background:var(--o);color:#fff !important}.mk-btn.w{background:#fff;color:var(--ink) !important}.mk-btn.ghost{background:var(--bg);color:var(--ink) !important}
.mk-btn.line{background:#fff;color:var(--ink) !important;box-shadow:inset 0 0 0 1px #d1d5db}.mk-btn.wa{background:#1faa53;color:#fff !important}.mk-btn.full{width:100%}.mk-btn.sm{height:38px;padding:0 14px;font-size:14px;border-radius:10px}
.mk-btn[disabled]{opacity:.5;cursor:not-allowed}
.mk-cats{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px;margin-bottom:26px}
.mk-cat{background:#fff;border-radius:18px;padding:14px 8px 12px;text-align:center;font-weight:600;font-size:13.5px;line-height:1.2;display:flex;flex-direction:column;align-items:center;gap:8px;transition:transform .15s,box-shadow .15s}
.mk-cat:hover{transform:translateY(-2px);box-shadow:0 10px 24px rgba(15,23,42,.08)}.mk-cat span{width:54px;height:54px;border-radius:16px;display:grid;place-items:center;background:var(--p2);color:var(--pa)}.mk-cat svg{width:28px;height:28px}
.mk-cat small{color:var(--mut);font-weight:500}.mk-cat.on{box-shadow:inset 0 0 0 2px var(--p)}
.mk-sec{margin:0 0 28px}.mk-sech{display:flex;align-items:center;gap:12px;margin-bottom:12px;flex-wrap:wrap}.mk-sech h2{margin:0;font-size:24px;display:flex;gap:8px;align-items:center}.mk-sech>a{margin-left:auto;color:var(--pa);font-weight:700;display:flex;align-items:center;gap:2px}
.mk-cd{display:inline-flex;gap:3px;align-items:center;font-variant-numeric:tabular-nums;font-weight:800}.mk-cd i{font-style:normal;background:var(--ink);color:#fff;border-radius:7px;padding:2px 6px;min-width:28px;text-align:center}
.mk-row{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(210px,232px);gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px}.mk-row>*{scroll-snap-align:start}
.mk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.mk-card{background:#fff;border-radius:var(--r);padding:10px;display:flex;flex-direction:column;gap:6px;position:relative;transition:box-shadow .15s}
.mk-card:hover{box-shadow:0 12px 30px rgba(15,23,42,.10)}.mk-card.sold{opacity:.6}
.mk-ph{position:relative;aspect-ratio:1;border-radius:12px;overflow:hidden;background:#f5f6f8;display:block}.mk-ph img{width:100%;height:100%;object-fit:contain;display:block;transition:opacity .25s}
.mk-ph img.b{position:absolute;inset:0;opacity:0}.mk-card:hover .mk-ph img.b{opacity:1}
.mk-heart{position:absolute;top:16px;right:16px;width:36px;height:36px;border-radius:99px;border:0;background:rgba(255,255,255,.95);display:grid;place-items:center;color:#94a3b8 !important;z-index:2;box-shadow:0 2px 8px rgba(15,23,42,.10)}
.mk-heart.on{color:#e11d48 !important}.mk-heart.on svg{fill:#e11d48}
.mk-badges{position:absolute;left:8px;top:8px;display:flex;flex-direction:column;gap:4px;align-items:flex-start;z-index:2}
.mk-b{border-radius:8px;padding:2px 7px;font-size:12px;font-weight:800;background:var(--ink);color:#fff;display:inline-flex;gap:3px;align-items:center}.mk-b svg{width:12px;height:12px}.mk-b.o{background:var(--o)}.mk-b.r{background:var(--bad)}.mk-b.p{background:var(--p);color:var(--pt)}.mk-b.g{background:var(--ok)}.mk-b.y{background:var(--gold);color:#3b2600}
.mk-price{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-top:2px}.mk-price b{font-size:20px;font-weight:800;letter-spacing:-.02em}.mk-price b.d{color:var(--o)}.mk-price s{color:var(--mut);font-size:13px}
.mk-name{font-size:14px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.6em}.mk-name:hover{color:var(--pa)}
.mk-rate{display:flex;align-items:center;gap:4px;font-size:13px;color:var(--mut)}.mk-rate>svg{width:15px;height:15px;color:var(--gold);fill:var(--gold)}.mk-rate b{color:var(--ink)}
.mk-cond{font-size:12.5px;font-weight:700;display:flex;gap:4px;align-items:flex-start;line-height:1.3}.mk-cond svg{width:14px;height:14px;margin-top:1px}.mk-cond.ok{color:var(--ok)}.mk-cond.w{color:var(--warn)}.mk-cond.rd{color:var(--bad)}
.mk-ship{font-size:12.5px;color:var(--mut);display:flex;gap:4px;align-items:center;flex-wrap:wrap}.mk-ship svg{width:14px;height:14px}
.mk-add{margin-top:auto;padding-top:2px}.mk-step{display:flex;align-items:center;justify-content:space-between;background:var(--p2);border-radius:12px;height:38px}
.mk-step button{width:38px;height:38px;border:0;background:none;color:var(--pa) !important;display:grid;place-items:center}.mk-step b{color:var(--pa);font-size:14px}
.mk-tag{display:inline-flex;align-items:center;gap:4px;border-radius:99px;padding:2px 9px;font-size:12px;font-weight:700;background:var(--p2);color:var(--pa)}.mk-tag svg{width:13px;height:13px}
.mk-tag.g{background:var(--ok2);color:var(--ok)}.mk-tag.b{background:#e6eefc;color:#1f4fb3}.mk-tag.rd{background:var(--bad2);color:var(--bad)}
.mk-cat-layout{display:grid;grid-template-columns:260px minmax(0,1fr);gap:18px;align-items:start}
.mk-filters{background:#fff;border-radius:var(--r);padding:16px;position:sticky;top:90px;max-height:calc(100vh - 110px);overflow:auto}
.mk-filters h4{margin:14px 0 8px;font-size:14px}.mk-filters label{display:flex;gap:8px;align-items:center;padding:4px 0;font-size:14px;cursor:pointer}
.mk-filters input[type=checkbox]{width:18px;height:18px;accent-color:var(--pa)}.mk-filters small{color:var(--mut);margin-left:auto}
.mk-range{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mk-range input{border:1px solid var(--line);border-radius:10px;padding:9px 10px;font:inherit;width:100%}
.mk-sorts{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px}.mk-sorts button{border:0;background:#fff;border-radius:99px;padding:8px 14px;font-weight:600;font-size:14px}
.mk-sorts button.on{background:var(--ink);color:#fff !important}.mk-sorts span{margin-left:auto;color:var(--mut);font-size:14px}
.mk-crumbs{display:flex;gap:6px;align-items:center;color:var(--mut);font-size:13px;margin-bottom:10px;flex-wrap:wrap}.mk-crumbs a:hover{color:var(--pa)}.mk-crumbs svg{width:14px;height:14px}
.mk-prod{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) 340px;gap:22px;align-items:start}
.mk-gal{display:grid;grid-template-columns:64px minmax(0,1fr);gap:10px}.mk-thumbs{display:flex;flex-direction:column;gap:8px}
.mk-thumbs button{border:2px solid transparent;border-radius:10px;padding:0;background:#fff;overflow:hidden;aspect-ratio:1}.mk-thumbs button.on{border-color:var(--pa)}.mk-thumbs img{width:100%;height:100%;object-fit:contain}
.mk-big{background:#fff;border-radius:20px;aspect-ratio:1;display:grid;place-items:center;overflow:hidden;position:relative}.mk-big img{width:100%;height:100%;object-fit:contain}
.mk-info h1{font-size:clamp(22px,2.4vw,30px);line-height:1.15;margin:8px 0}
.mk-panel{background:#fff;border-radius:var(--r);padding:16px}
.mk-buy{position:sticky;top:90px;display:grid;gap:12px}.mk-buy .mk-price b{font-size:32px}.mk-buy .sv{color:var(--ok);font-weight:700;font-size:14px}
.mk-dealbox{background:linear-gradient(135deg,#fff1e8,#ffe4d1);border-radius:12px;padding:10px 12px;display:flex;gap:8px;align-items:center;font-weight:700;color:#9a3a07;flex-wrap:wrap}
.mk-li{display:flex;gap:10px;align-items:flex-start;font-size:14px;padding:5px 0}.mk-li svg{color:var(--pa);margin-top:1px}
.mk-condbox{border-radius:14px;padding:14px 16px;border:1px solid var(--line);background:#fff;margin-top:12px}
.mk-condbox h3{margin:0 0 2px;font-size:17px}.mk-condbox>p{margin:0 0 8px;color:var(--mut);font-size:14px}
.mk-condbox.w{border-color:#f3cf9b;background:#fffaf2}.mk-condbox.rd{border-color:#f1b5b5;background:#fff6f6}.mk-condbox.ok{border-color:#bfe6d4;background:#f4fbf8}
.mk-dph{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}.mk-dph button{border:1px solid var(--line);border-radius:10px;padding:0;background:#fff;overflow:hidden;text-align:left;display:flex;flex-direction:column}
.mk-dph img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}.mk-dph span{font-size:12px;line-height:1.3;padding:5px 7px;color:var(--ink)}
.mk-lb{position:fixed;inset:0;z-index:90;background:rgba(15,23,42,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;gap:12px;color:#fff}
.mk-lb img{max-width:100%;max-height:78vh;border-radius:12px;object-fit:contain;background:#000}.mk-lb p{margin:0;font-size:16px;text-align:center;max-width:640px}
.mk-lb .x{position:absolute;top:14px;right:14px;background:rgba(255,255,255,.15);border:0;border-radius:99px;width:44px;height:44px;color:#fff !important;display:grid;place-items:center}
.mk-lb .nav{display:flex;gap:10px}.mk-lb .nav button{background:rgba(255,255,255,.15);border:0;border-radius:10px;height:42px;padding:0 16px;color:#fff !important;font-weight:700}
.mk-condbox h4{display:flex;gap:6px;align-items:center;margin:10px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--mut)}
.mk-condbox ul{margin:0;padding:0;list-style:none;display:grid;gap:4px}.mk-condbox li{display:flex;gap:8px;align-items:flex-start;font-size:15px}
.mk-condbox li svg{width:18px;height:18px;margin-top:2px}.mk-condbox li.w svg{color:var(--warn)}.mk-condbox li.rd svg{color:var(--bad)}.mk-condbox li.ok svg{color:var(--ok)}
.mk-specs{width:100%;border-collapse:collapse;font-size:14.5px}.mk-specs td{padding:8px 0;border-bottom:1px dashed var(--line);vertical-align:top}.mk-specs td:first-child{color:var(--mut);width:42%;padding-right:10px}
.mk-tabs{display:flex;gap:4px;border-bottom:1px solid #d9dde3;margin:26px 0 14px;overflow-x:auto}.mk-tabs button{border:0;background:none;padding:12px 14px;font-weight:700;font-size:16px;color:var(--mut) !important;border-bottom:3px solid transparent;white-space:nowrap}
.mk-tabs button.on{color:var(--ink) !important;border-bottom-color:var(--pa)}.mk-tabs small{font-weight:600}
.mk-rv{display:grid;grid-template-columns:260px minmax(0,1fr);gap:22px;align-items:start}
.mk-rvsum{background:#fff;border-radius:var(--r);padding:16px}.mk-rvsum .big{font-size:42px;font-weight:800;line-height:1}.mk-bars div{display:grid;grid-template-columns:24px 1fr 26px;gap:8px;align-items:center;font-size:13px;color:var(--mut)}
.mk-bars i{display:block;height:7px;border-radius:99px;background:var(--bg);overflow:hidden}.mk-bars i b{display:block;height:100%;background:var(--gold)}
.mk-msg{background:#fff;border-radius:var(--r);padding:14px 16px;margin-bottom:10px}.mk-msg .h{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:14px}.mk-msg .h b{font-size:15px}.mk-msg .h time{color:var(--mut);margin-left:auto;font-size:13px}
.mk-msg p{margin:6px 0 0}.mk-reply{margin-top:10px;background:var(--bg);border-radius:12px;padding:10px 12px;font-size:14px;border-left:3px solid var(--p)}.mk-reply b{color:var(--pa)}
.mk-stars{display:inline-flex;gap:1px}.mk-stars svg{width:16px;height:16px;color:#d1d5db}.mk-stars svg.on{color:var(--gold);fill:var(--gold)}
.mk-starpick{display:flex;gap:4px}.mk-starpick button{border:0;background:none;padding:2px}.mk-starpick svg{width:32px;height:32px;color:#d1d5db}.mk-starpick svg.on{color:var(--gold);fill:var(--gold)}
.mk-form{display:grid;gap:12px}.mk-form label{display:grid;gap:4px;font-weight:600;font-size:14px}
.mk-form input,.mk-form textarea,.mk-form select{border:1px solid #d1d5db;border-radius:12px;padding:11px 12px;font:inherit;font-size:16px;background:#fff;color:var(--ink);width:100%}
.mk-form input:focus,.mk-form textarea:focus,.mk-form select:focus{outline:2px solid var(--p);outline-offset:1px}
.mk-seg{display:flex;gap:6px;flex-wrap:wrap}.mk-seg button{border:1px solid var(--line);background:#fff;border-radius:99px;padding:7px 14px;font-weight:600;font-size:14px;display:inline-flex;gap:6px;align-items:center}.mk-seg button svg{width:16px;height:16px}
.mk-seg button.on{background:var(--ink);color:#fff !important;border-color:var(--ink)}
.mk-opts{display:grid;gap:8px}.mk-opt{display:flex !important;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:14px;padding:12px;background:#fff;cursor:pointer;font-weight:500 !important}
.mk-opt:has(input:checked){border-color:var(--pa);background:var(--p2)}.mk-opt input{margin-top:3px;accent-color:var(--pa);width:18px !important;height:18px}.mk-opt b{display:block}.mk-opt small{color:var(--mut)}.mk-opt em{margin-left:auto;font-style:normal;font-weight:700;white-space:nowrap}
.mk-cart{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:22px;align-items:start}
.mk-line{display:flex;gap:12px;align-items:center;background:#fff;border-radius:14px;padding:10px;margin-bottom:10px}
.mk-line img{width:76px;height:76px;border-radius:10px;object-fit:contain;background:#f5f6f8;flex:none}.mk-line .t{flex:1;display:grid;gap:2px;justify-items:start}.mk-line .t b{font-size:15px;line-height:1.3}
.mk-sum{background:#fff;border-radius:var(--r);padding:16px;position:sticky;top:90px}.mk-sum .r2{display:flex;justify-content:space-between;padding:4px 0;gap:10px}.mk-sum .tot{font-size:21px;font-weight:800;border-top:1px solid var(--line);margin-top:6px;padding-top:10px}
.mk-days{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}.mk-days button{flex:none;border:1px solid var(--line);background:#fff;border-radius:12px;padding:8px 12px;min-width:78px;text-align:center;line-height:1.2}
.mk-days button b{display:block;font-size:15px}.mk-days button small{color:var(--mut);font-size:12px}.mk-days button.on{border-color:var(--pa);background:var(--p2);box-shadow:inset 0 0 0 1px var(--p)}
.mk-contact{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.mk-modal.chat>div{max-width:520px;width:100%;padding:16px}.mk-chat{display:flex;flex-direction:column;gap:10px;height:min(78vh,640px)}
.mk-chat-it{display:flex;gap:10px;align-items:center;padding:8px 40px 8px 8px;border:1px solid var(--line);border-radius:12px}.mk-chat-it img{width:48px;height:48px;border-radius:8px;object-fit:cover;background:var(--bg)}.mk-chat-it b{display:block;font-size:14px;line-height:1.25}.mk-chat-it span{font-size:13px;color:var(--mut)}
.mk-chat-msgs{flex:1;overflow-y:auto;background:var(--bg);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px}
.mk-bub{max-width:82%;padding:8px 12px;border-radius:14px;font-size:15px;line-height:1.4;word-wrap:break-word}.mk-bub small{display:block;font-weight:700;font-size:12px;color:var(--mut)}.mk-bub time{display:block;font-size:11px;color:var(--mut);margin-top:3px;text-align:right}
.mk-bub.out{align-self:flex-end;background:var(--p);color:var(--pt);border-bottom-right-radius:4px}.mk-bub.out time{color:#5c4300}.mk-bub.in{align-self:flex-start;background:#fff;border:1px solid var(--line);border-bottom-left-radius:4px}
.mk-chat-sys{align-self:center;font-size:12px;color:var(--mut);display:flex;gap:6px;align-items:center;text-align:center}.mk-chat-sys svg{width:14px;height:14px}
.mk-chat-f{display:flex;gap:8px}.mk-chat-f textarea{flex:1;resize:none;border:1px solid var(--line);border-radius:12px;padding:12px;font:inherit;font-size:16px;min-height:46px;max-height:120px}.mk-chat-f .mk-btn{padding:0 16px}
.mk-chat-note{margin:0;font-size:12px;color:var(--mut)}
.mk-paysteps{margin:0 0 12px;padding-left:20px;display:grid;gap:8px}.mk-paysteps b{font-size:16px}.mk-copy{cursor:pointer;display:inline-flex;gap:4px;align-items:center;background:var(--p2);border-radius:8px;padding:1px 8px}.mk-copy svg{width:14px;height:14px}
.mk-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:16px 0}.mk-steps div{text-align:center;font-size:13px;font-weight:600;color:var(--mut)}.mk-steps i{display:block;height:6px;border-radius:99px;background:#dde3ea;margin-bottom:6px}
.mk-steps .on{color:var(--ink)}.mk-steps .on i{background:var(--p)}
.mk-note{background:#fff8e6;border:1px solid #f3dca2;border-radius:12px;padding:10px 12px;font-size:14px;color:#6b4d00}
.mk-okbox{background:var(--ok2);border-radius:14px;padding:14px 16px;color:#0b5e41}
.mk-empty{text-align:center;padding:50px 16px;color:var(--mut)}.mk-empty>svg{width:56px;height:56px;color:#cbd5e1}
.mk-err{color:var(--bad);font-weight:600;margin:0}
.mk-trust{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:0 0 26px}.mk-trust>div{background:#fff;border-radius:var(--r);padding:14px;display:flex;gap:12px;align-items:center;font-size:13.5px;color:var(--mut)}
.mk-trust b{display:block;color:var(--ink);font-size:15px}.mk-trust .i{width:42px;height:42px;border-radius:12px;background:var(--p2);color:var(--pa);display:grid;place-items:center;flex:none}
.mk-foot{background:#0f172a;color:#94a3b8;padding:34px 16px 40px;font-size:14px}.mk-foot>div{max-width:1320px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:22px}.mk-foot b{color:#fff;display:block;margin-bottom:8px}
.mk-toast{position:fixed;left:50%;bottom:30px;transform:translateX(-50%);background:#0f172a;color:#fff;border-radius:12px;padding:12px 18px;z-index:90;font-weight:600;max-width:90vw;box-shadow:0 10px 30px rgba(0,0,0,.25);font-family:'Hanken Grotesk',system-ui,sans-serif}
.mk-modal{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:80;display:grid;place-items:center;padding:16px}
.mk-modal>div{background:#fff;border-radius:22px;padding:24px;width:min(440px,100%);max-height:calc(100vh - 32px);overflow:auto;position:relative}
.mk-modal h2{margin:0 0 6px}.mk-modal .x{position:absolute;top:12px;right:12px;border:0;background:var(--bg);width:36px;height:36px;border-radius:99px;display:grid;place-items:center}
.mk-code{font-size:28px !important;letter-spacing:.4em;text-align:center;font-weight:800}
.mk-acc{display:grid;grid-template-columns:240px minmax(0,1fr);gap:18px;align-items:start}.mk-accnav{background:#fff;border-radius:var(--r);padding:8px}
.mk-accnav button{display:flex;gap:10px;align-items:center;width:100%;border:0;background:none;padding:11px 12px;border-radius:10px;font-weight:600;text-align:left}.mk-accnav button.on{background:var(--p2);color:var(--pa) !important}
.mk-ord{background:#fff;border-radius:var(--r);padding:14px 16px;margin-bottom:10px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.mk-pill{border-radius:99px;padding:3px 10px;font-size:12.5px;font-weight:700;background:var(--bg)}.mk-pill.ok{background:var(--ok2);color:var(--ok)}.mk-pill.p{background:var(--p2);color:var(--pa)}.mk-pill.o{background:var(--o2);color:#b4470c}.mk-pill.r{background:var(--bad2);color:var(--bad)}
.mk-nav,.mk-sheetbtn,.mk-buybar{display:none}.mk-mega[hidden]{display:none}
@media(max-width:1100px){.mk-prod{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.mk-buy{grid-column:1/-1;position:static}.mk-icons .mk-ib:nth-child(2){display:none}}
@media(max-width:900px){
  .mk-util .hm{display:none}.mk-bar{flex-wrap:wrap;gap:10px;padding:10px 12px}.mk-catbtn,.mk-icons{display:none}.mk-search{order:3;flex-basis:100%;height:44px}.mk-logo{flex:1;max-width:none;font-size:16px}.mk-logo i{width:36px;height:36px}
  .mk-hero,.mk-cat-layout,.mk-cart,.mk-rv,.mk-acc,.mk-prod{grid-template-columns:minmax(0,1fr)}.mk-side{grid-template-columns:1fr 1fr}.mk-slides{min-height:230px}.mk-slide{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);padding:18px 18px 34px}.mk-slide p{font-size:14px;margin-bottom:10px}.mk-slide .mk-btn{height:38px;font-size:14px}.mk-dots{left:18px;bottom:12px}
  .mk-tile{min-height:120px;padding:14px}.mk-tile h3{font-size:15px;max-width:100%}.mk-tile p{display:none}.mk-tile img{width:70px}
  .mk-cats{grid-auto-flow:column;grid-auto-columns:88px;grid-template-columns:none;overflow-x:auto;margin-bottom:18px}.mk-cat{font-size:12px;padding:10px 4px}.mk-cat span{width:46px;height:46px}
  .mk-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.mk-row{grid-auto-columns:46%}.mk-price b{font-size:17px}.mk-card{padding:8px}.mk-heart{top:12px;right:12px;width:32px;height:32px}
  .mk-filters{display:none;position:fixed;inset:auto 0 0 0;top:auto;max-height:84vh;z-index:85;border-radius:22px 22px 0 0;box-shadow:0 -20px 40px rgba(0,0,0,.2);padding-bottom:24px}.mk-filters.open{display:block}
  .mk-sheetbtn{display:inline-flex}.mk-trust{grid-template-columns:1fr 1fr}.mk-gal{grid-template-columns:minmax(0,1fr)}.mk-thumbs{flex-direction:row;order:2;overflow-x:auto}.mk-thumbs button{width:58px;flex:none}
  .mk-buy .mk-price b{font-size:28px}.mk-sum{position:static}.mk-accnav{display:flex;overflow-x:auto}.mk-accnav button{white-space:nowrap;width:auto}
  .mk-nav{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid var(--line);z-index:40;padding:6px 4px calc(6px + env(safe-area-inset-bottom))}
  .mk-nav a{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:600;color:var(--mut);position:relative}.mk-nav a.on{color:var(--pa)}.mk-nav svg{width:24px;height:24px}
  .mk-nav b{position:absolute;top:-4px;left:56%;background:var(--o);color:#fff;border-radius:99px;min-width:18px;height:18px;font-size:11px;display:grid;place-items:center;padding:0 4px}
  .mk-buybar{position:fixed;left:0;right:0;bottom:60px;background:#fff;border-top:1px solid var(--line);padding:8px 12px;display:flex;gap:10px;align-items:center;z-index:39}.mk-buybar .mk-btn{flex:1}
  .mk-slide{grid-template-columns:minmax(0,1fr) 96px;align-items:start;padding:16px 16px 30px}.mk-slide h2{font-size:19px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin:6px 0}
  .mk-slide p{font-size:13px}.mk-slide p b{font-size:18px !important}.mk-slide img{max-height:120px;margin-top:30px}.mk-slide .mk-cd i{min-width:24px;padding:1px 4px}.mk-slides{min-height:250px}
  .mk-line{flex-wrap:wrap}.mk-line .t{flex:1 1 calc(100% - 100px)}.mk-line .mk-step{margin-left:auto}
  .mk-main{padding:12px 12px 90px}.mk-main.hasbar{padding-bottom:150px}.mk-sech h2{font-size:20px}.mk-toast{bottom:136px}.mk-foot{padding-bottom:90px}
}
`;

// ---------- State ----------
let info = null, root = null, poll = null, ticker = null, slideTimer = null, megaOpen = false;
const filt = { cat: '', q: '', conds: [], brands: [], min: '', max: '', rating: 0, stock: true, warranty: false, deals: false, sort: 'pop' };
const cart = { get: () => ls.get(CART_KEY, []), set: (c) => { ls.set(CART_KEY, c); drawCounts(); } };
const count = () => cart.get().reduce((t, l) => t + l.qty, 0);
const favs = () => new Set(info?.me?.favorites || []);
const signedIn = () => !!info?.me;
function toast(msg) { document.querySelectorAll('.mk-toast').forEach((x) => x.remove()); const t = document.createElement('div'); t.className = 'mk-toast'; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 2600); }
function drawCounts() {
  const n = count(); root?.querySelectorAll('[data-count]').forEach((b) => { b.textContent = n; b.hidden = !n; });
  const f = favs().size; root?.querySelectorAll('[data-fcount]').forEach((b) => { b.textContent = f; b.hidden = !f; });
}
const go = (h) => { if (location.hash === h) route(); else location.hash = h; };
const here = () => location.hash.startsWith('#boutique') || location.pathname.replace(/\/+$/, '') === '/boutique';
const byId = () => Object.fromEntries(info.items.map((i) => [i.id, i]));
const catName = (id) => tx(info.categories.find((c) => String(c.id) === String(id))?.name || '');
const pct = (it) => { const ref = it.was_price || (it.new_price > it.price ? it.new_price : 0); return ref > it.price ? Math.round((1 - it.price / ref) * 100) : 0; };
const nDefects = (it) => (it.defects || []).filter((k) => DEFECTS[k]?.g !== 'box').length + (it.defects_note ? 1 : 0);
const shopTxt = (k) => (lang === 'en' && info.shop[`${k}_en`]) || info.shop[k] || '';
const itemUrl = (id) => `${location.origin}${location.pathname}#boutique/a/${id}`;
const waLink = (text) => `https://wa.me/${String(info.shop.whatsapp || '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
const stars = (r) => `<span class="mk-stars">${[1, 2, 3, 4, 5].map((k) => ic('star', r >= k - 0.25 ? 'on' : '')).join('')}</span>`;
const condTxt = (it) => `${condLabel(it.condition, lang)}${it.grade && ['occasion', 'reconditionne'].includes(it.condition) ? ` · ${gradeLabel(it.grade, lang)}` : ''}`;
const stockTxt = (n) => (n <= 0 ? T('Vendu', 'Sold') : n === 1 ? T('Dernier exemplaire', 'Last one') : n <= 3 ? T(`Plus que ${n} en stock`, `Only ${n} left`) : T('En stock', 'In stock'));
const cdHtml = (ends) => (ends ? `<span class="mk-cd" data-ends="${esc(ends)}"></span>` : '');
function tick() {
  root?.querySelectorAll('[data-ends]').forEach((el) => {
    let s = Math.max(0, Math.floor((Date.parse(el.dataset.ends) - Date.now()) / 1000));
    const d = Math.floor(s / 86400); s %= 86400; const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const sec = s % 60; const p = (n) => String(n).padStart(2, '0');
    el.innerHTML = `${d ? `<i>${d}${T('j', 'd')}</i>` : ''}<i>${p(h)}</i>:<i>${p(m)}</i>:<i>${p(sec)}</i>`;
  });
}
const deliveryHint = () => (new Date(Date.now() + 3600e3).getUTCHours() < 16 ? T('Livrable aujourd\'hui', 'Delivered today') : T('Livrable demain', 'Delivered tomorrow'));

// ---------- Mount / shell ----------
export async function mount(el) {
  root = el;
  if (!document.getElementById('mk-css')) { const s = document.createElement('style'); s.id = 'mk-css'; s.textContent = CSS; document.head.append(s); }
  document.documentElement.style.background = '#f3f4f6';
  root.innerHTML = `<div class="mk"><div class="mk-empty">${T('Chargement de la boutique…', 'Loading the store…')}</div></div>`;
  try { await loadInfo(); } catch (e) { root.innerHTML = `<div class="mk"><div class="mk-empty"><b>${esc(e.message)}</b></div></div>`; return; }
  clearInterval(ticker); ticker = setInterval(tick, 1000);
  route();
}
async function loadInfo() {
  try { info = await call('GET', '/api/store/info'); }
  catch (e) { if (e.status === 403 || e.status === 401) { ls.del(TOKEN_KEY); info = await call('GET', '/api/store/info'); } else throw e; }
}
export const mounted = () => !!root?.querySelector('.mk');
/** Leaving the store for the back office: stop timers. */
export function unmount() { clearInterval(poll); poll = null; clearInterval(slideTimer); slideTimer = null; }
function setLang(l) { lang = l; try { localStorage.setItem('tk:lang', l); } catch {} document.documentElement.lang = l; route(); }

function shell(inner, { active = '', bar = '' } = {}) {
  const s = info.shop;
  document.title = `${s.name} · ${T('Boutique en ligne', 'Online store')}`;
  return `<div class="mk">
  <div class="mk-util"><div><span>${ic('truck')}<b>${T(`Livraison partout à ${s.city}`, `Delivery anywhere in ${s.city}`)} : ${money(s.delivery_fee_city)}</b></span><span class="hm">${ic('pin')}${T('Retrait gratuit', 'Free pickup')} : ${esc(s.pickup_address || '')}</span>
    <span class="hm">${ic('shield')}${T('Garantie écrite sur chaque appareil', 'Written warranty on every device')}</span>
    <span class="sp"></span><button type="button" id="mk-lang">${ic('globe')}${T('English', 'Français')}</button></div></div>
  <header class="mk-top"><div class="mk-bar">
    <a class="mk-logo" href="#boutique">${s.logo ? `<img src="${esc(s.logo)}" alt="" style="height:40px;border-radius:10px">` : `<i>${esc(s.name.trim()[0] || 'T')}</i>`}<span>${esc(s.name)}<small>${T('Électronique importée USA · Europe', 'Electronics imported from USA · Europe')}</small></span></a>
    <button class="mk-catbtn" id="mk-catbtn" type="button">${ic(megaOpen ? 'x' : 'menu')}${T('Catalogue', 'Catalogue')}</button>
    <form class="mk-search" id="mk-sf" role="search"><input id="mk-q" type="search" placeholder="${T('iPhone, imprimante HP, routeur, projecteur…', 'iPhone, HP printer, router, projector…')}" value="${esc(filt.q)}" aria-label="${T('Rechercher', 'Search')}"><button aria-label="${T('Rechercher', 'Search')}">${ic('search')}</button></form>
    <nav class="mk-icons"><a class="mk-ib" href="#boutique/compte">${ic('user')}<span>${signedIn() ? esc((info.me.name || '').split(' ')[0] || T('Profil', 'Profile')) : T('Se connecter', 'Sign in')}</span></a>
      <a class="mk-ib" href="#boutique/compte/commandes">${ic('box')}<span>${T('Commandes', 'Orders')}</span></a>
      <a class="mk-ib" href="#boutique/favoris">${ic('heart')}<span>${T('Favoris', 'Favourites')}</span><b data-fcount hidden></b></a>
      <a class="mk-ib" href="#boutique/panier">${ic('cart')}<span>${T('Panier', 'Cart')}</span><b data-count hidden></b></a></nav></div>
    <div class="mk-mega" id="mk-mega" ${megaOpen ? '' : 'hidden'}><div>${info.categories.map((c) => `<a href="#boutique/c/${c.id}"><span>${ic(catIcon(c.name))}</span><div>${esc(tx(c.name))}<small>${c.n} ${T('articles', 'items')}</small></div></a>`).join('')}
      <a href="#boutique/c/all?deals=1"><span style="color:var(--o)">${ic('bolt')}</span><div>${T('Promotions', 'Deals')}<small>${T('Ventes flash et prix du jour', 'Flash sales and deal of the day')}</small></div></a></div></div>
  </header>
  <main class="mk-main ${bar ? 'hasbar' : ''}">${inner}</main>${bar}
  <footer class="mk-foot"><div><div><b>${esc(s.name)}</b>${esc(shopTxt('about') || shopTxt('tagline'))}</div>
    <div><b>${T('Nous trouver', 'Find us')}</b>${esc(s.pickup_address || s.address || '')}<br>${esc(shopTxt('hours'))}</div>
    <div><b>${T('Nous contacter', 'Contact us')}</b>${esc(s.phone || '')}${s.whatsapp ? `<br><a href="${waLink('Bonjour')}" target="_blank" rel="noopener">WhatsApp : +${esc(s.whatsapp)}</a>` : ''}</div>
    <div><b>${T('Acheter en confiance', 'Buy with confidence')}</b>${T('Défauts écrits sur chaque fiche, garantie en boutique, paiement MTN MoMo, Orange Money ou à la livraison.', 'Defects written on every listing, in-store warranty, pay with MTN MoMo, Orange Money or on delivery.')}<br><span style="opacity:.7">${T('Propulsé par Teknons', 'Powered by Teknons')}</span></div></div></footer>
  <nav class="mk-nav"><a href="#boutique" class="${active === 'home' ? 'on' : ''}">${ic('home')}${T('Accueil', 'Home')}</a><a href="#boutique/c/all" class="${active === 'cat' ? 'on' : ''}">${ic('grid')}${T('Catalogue', 'Catalogue')}</a>
    <a href="#boutique/favoris" class="${active === 'fav' ? 'on' : ''}">${ic('heart')}${T('Favoris', 'Favourites')}<b data-fcount hidden></b></a><a href="#boutique/panier" class="${active === 'cart' ? 'on' : ''}">${ic('cart')}${T('Panier', 'Cart')}<b data-count hidden></b></a>
    <a href="#boutique/compte" class="${active === 'acc' ? 'on' : ''}">${ic('user')}${signedIn() ? T('Profil', 'Profile') : T('Connexion', 'Sign in')}</a></nav></div>`;
}
function wireShell() {
  drawCounts(); tick();
  root.querySelector('#mk-lang').onclick = () => setLang(lang === 'en' ? 'fr' : 'en');
  root.querySelector('#mk-catbtn').onclick = () => { megaOpen = !megaOpen; root.querySelector('#mk-mega').hidden = !megaOpen; root.querySelector('#mk-catbtn').innerHTML = `${ic(megaOpen ? 'x' : 'menu')}${T('Catalogue', 'Catalogue')}`; };
  root.querySelector('#mk-sf').onsubmit = (e) => { e.preventDefault(); filt.q = root.querySelector('#mk-q').value.trim(); filt.cat = ''; Object.assign(filt, { conds: [], brands: [], deals: false }); go('#boutique/c/all?keep=1'); };
  wireCards(root);
}
function wireCards(scope) {
  scope.querySelectorAll('[data-fav]').forEach((b) => (b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); toggleFav(Number(b.dataset.fav)); }));
  scope.querySelectorAll('[data-add]').forEach((b) => (b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); addToCart(Number(b.dataset.add), 1); }));
  scope.querySelectorAll('[data-dec]').forEach((b) => (b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); addToCart(Number(b.dataset.dec), -1); }));
}
async function toggleFav(id) {
  if (!signedIn() && !(await loginModal(T('Connectez-vous pour garder vos favoris sur tous vos appareils.', 'Sign in to keep your favourites on all your devices.')))) return;
  const on = !favs().has(id);
  try { const r = await call('POST', `/api/store/favorites/${id}`, { on }); info.me.favorites = r.favorites; toast(on ? T('Ajouté aux favoris', 'Added to favourites') : T('Retiré des favoris', 'Removed from favourites')); }
  catch (e) { toast(e.message); }
  root.querySelectorAll(`[data-fav="${id}"]`).forEach((b) => b.classList.toggle('on', favs().has(id))); drawCounts();
  if (location.hash.startsWith('#boutique/favoris')) route();
}
function addToCart(id, d) {
  const it = byId()[id]; if (!it) return;
  const c = cart.get(); const l = c.find((x) => x.id === id);
  if (l) l.qty = Math.min(it.available, l.qty + d); else if (d > 0) c.push({ id, qty: 1 });
  cart.set(c.filter((x) => x.qty > 0));
  if (d > 0 && !l) toast(T('Ajouté au panier', 'Added to cart'));
  root.querySelectorAll(`[data-addw="${id}"]`).forEach((w) => { w.innerHTML = addBtn(it); wireCards(w); });
}
const inCart = (id) => cart.get().find((l) => l.id === id)?.qty || 0;
function addBtn(it) {
  const q = inCart(it.id);
  if (it.available <= 0) return `<button class="mk-btn sm full ghost" disabled>${T('Vendu', 'Sold')}</button>`;
  if (!q) return `<button class="mk-btn sm full" data-add="${it.id}">${ic('cart')}${T('Ajouter au panier', 'Add to cart')}</button>`;
  return `<div class="mk-step"><button data-dec="${it.id}" aria-label="${T('Moins', 'Less')}">${ic(q > 1 ? 'minus' : 'trash')}</button><b>${q} ${T('au panier', 'in cart')}</b><button data-add="${it.id}" ${q >= it.available ? 'disabled' : ''} aria-label="${T('Plus', 'More')}">${ic('plus')}</button></div>`;
}

export function route() {
  if (!info || !root) return;
  clearInterval(poll); poll = null; clearInterval(slideTimer); slideTimer = null;
  document.documentElement.lang = lang;
  const raw = decodeURIComponent(location.hash.replace(/^#boutique\/?/, ''));
  const [path, query = ''] = raw.split('?');
  const [page, arg] = path.split('/');
  const q = Object.fromEntries(new URLSearchParams(query));
  if (page !== 'c') megaOpen = false;
  if (page === 'a' && arg) return productPage(Number(arg), q);
  if (page === 'c') {
    megaOpen = false;
    if (!q.keep) Object.assign(filt, { conds: q.cond ? [q.cond] : [], brands: [], min: '', max: '', rating: 0, warranty: false, deals: !!q.deals, sort: q.sort || 'pop', q: q.q || '' });
    filt.cat = arg && arg !== 'all' ? arg : '';
    return catalogue();
  }
  if (page === 'panier') return cartPage();
  if (page === 'favoris') return favPage();
  if (page === 'compte') return accountPage(arg || 'commandes');
  if (page === 'commande' && arg) return orderPage(arg);
  return home();
}

// ---------- Cards ----------
function card(it) {
  const off = pct(it); const fav = favs().has(it.id); const nd = nDefects(it);
  const cond = it.condition === 'pieces' ? `<span class="mk-cond rd">${ic('alert')}${T('Pour pièces, ne fonctionne pas', 'For parts, not working')}</span>`
    : nd ? `<span class="mk-cond w">${ic('alert')}${esc(condTxt(it))} · ${nd} ${T(nd > 1 ? 'défauts' : 'défaut', nd > 1 ? 'defects' : 'defect')}</span>`
      : `<span class="mk-cond ok">${ic('check')}${esc(condTxt(it))}${it.condition !== 'neuf' ? ` · ${T('sans défaut', 'no defects')}` : ''}</span>`;
  const badges = [it.deal ? `<span class="mk-b y">${ic('bolt')}${T('Prix du jour', 'Deal of the day')}</span>` : it.was_price && it.promo_ends ? `<span class="mk-b r">${ic('bolt')}${T('Vente flash', 'Flash sale')}</span>` : '',
    off ? `<span class="mk-b o">−${off} %</span>` : '', it.condition === 'neuf' ? `<span class="mk-b g">${T('Neuf', 'New')}</span>` : it.condition === 'reconditionne' ? `<span class="mk-b p">${T('Reconditionné', 'Refurbished')}</span>` : '',
    it.offer ? `<span class="mk-b g">${T('Votre prix', 'Your price')}</span>` : ''].join('');
  return `<div class="mk-card ${it.available <= 0 ? 'sold' : ''}">
    <a class="mk-ph" href="#boutique/a/${it.id}">${it.photo ? `<img src="${esc(it.photo)}" alt="${esc(tx(it.name))}" loading="lazy">` : ''}${it.photo2 ? `<img class="b" src="${esc(it.photo2)}" alt="" loading="lazy">` : ''}<span class="mk-badges">${badges}</span></a>
    <button class="mk-heart ${fav ? 'on' : ''}" data-fav="${it.id}" aria-label="${T('Favori', 'Favourite')}">${ic('heart')}</button>
    <div class="mk-price"><b class="${it.was_price ? 'd' : ''}">${money(it.price)}</b>${it.was_price ? `<s>${money(it.was_price)}</s>` : it.new_price > it.price ? `<s>${money(it.new_price)}</s>` : ''}</div>
    <a class="mk-name" href="#boutique/a/${it.id}">${esc(tx(it.name))}</a>
    ${it.reviews ? `<div class="mk-rate">${ic('star')}<b>${rnum(it.rating)}</b> · ${it.reviews} ${T('avis', it.reviews > 1 ? 'reviews' : 'review')}</div>` : it.comments ? `<div class="mk-rate">${icS('chat', 'width:14px;height:14px')} ${it.comments} ${T(it.comments > 1 ? 'questions' : 'question', it.comments > 1 ? 'questions' : 'question')}</div>` : ''}
    ${cond}
    ${it.promo_ends && it.was_price ? `<div class="mk-ship" style="color:var(--bad);font-weight:700">${ic('clock')}${T('Fin dans', 'Ends in')} ${cdHtml(it.promo_ends)}</div>` : `<div class="mk-ship">${ic('truck')}${it.available > 0 ? deliveryHint() : stockTxt(0)}</div>`}
    <div class="mk-add" data-addw="${it.id}">${addBtn(it)}</div></div>`;
}

// ---------- Home ----------
const isNet = (i) => /c_router|c_ap|c_switch/.test(catIcon(i.category));
function home() {
  const s = info.shop; const all = info.items.filter((i) => i.available > 0);
  const flash = all.filter((i) => i.was_price && !i.deal).sort((a, b) => pct(b) - pct(a));
  const deal = info.deal && byId()[info.deal.product_id];
  const fresh = all.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 12);
  const top = all.filter((i) => i.reviews).sort((a, b) => b.rating - a.rating || b.reviews - a.reviews).slice(0, 12);
  const refurb = all.filter((i) => i.condition === 'reconditionne').slice(0, 12);
  const pieces = all.filter((i) => i.condition === 'pieces');
  const network = all.filter(isNet);
  const flashEnds = flash.map((i) => i.promo_ends).filter(Boolean).sort()[0];
  const feat = all.filter((i) => i.featured);
  const slides = [
    deal ? { bg: 'linear-gradient(120deg,#ff7a18,#f24b1d 55%,#c81d5a)', k: `${ic('bolt')} ${T('Prix du jour', 'Deal of the day')}`, h: tx(deal.name), p: `<b style="font-size:22px">${money(deal.price)}</b> <s style="opacity:.75">${money(deal.list_price)}</s><br>${T('Se termine dans', 'Ends in')} ${cdHtml(info.deal.ends_at)}`, img: deal.photo, href: `#boutique/a/${deal.id}`, cta: T('J\'en profite', 'Grab it') } : null,
    flash.length ? { bg: 'linear-gradient(120deg,#ffc400,#ffd60a 55%,#ffe766);color:#111827', k: `${ic('clock')} ${T('Ventes flash', 'Flash sales')}`, h: T(`Jusqu'à −${pct(flash[0])} % sur ${flash.length} articles`, `Up to −${pct(flash[0])}% on ${flash.length} items`), p: flashEnds ? `${T('Encore', 'Only')} ${cdHtml(flashEnds)}` : '', img: flash[0].photo, href: '#boutique/c/all?deals=1', cta: T('Voir les promos', 'See the deals') } : null,
    { bg: 'linear-gradient(120deg,#0f172a,#1e293b 60%,#334155)', k: `${ic('shield')} ${T('Importé des USA et d\'Europe', 'Imported from the USA and Europe')}`, h: lang === 'en' ? (s.tagline_en || s.tagline) : s.tagline, p: T('Chaque défaut est écrit sur la fiche. Garantie en boutique.', 'Every defect is written on the listing. In-store warranty.'), img: (feat[0] || all[0])?.photo, href: '#boutique/c/all', cta: T('Voir le catalogue', 'Browse the catalogue') },
  ].filter(Boolean);
  const tiles = [
    { bg: '#fff4c2', c: '#5c4300', h: T('Reconditionnés garantis', 'Certified refurbished'), p: T(`${refurb.length} appareils contrôlés en atelier`, `${refurb.length} workshop-checked devices`), img: refurb[0]?.photo, href: '#boutique/c/all?cond=reconditionne' },
    { bg: '#fff1e8', c: '#9a3a07', h: T('Pour pièces', 'For parts'), p: T('Pour les réparateurs : prix cassés', 'For repairers: rock-bottom prices'), img: pieces[0]?.photo, href: '#boutique/c/all?cond=pieces' },
  ];
  const sec = (title, list, href, extra = '') => (list.length ? `<section class="mk-sec"><div class="mk-sech"><h2>${title}</h2>${extra}<a href="${href}">${T('Tout voir', 'See all')}${ic('next')}</a></div><div class="mk-row">${list.map(card).join('')}</div></section>` : '');
  root.innerHTML = shell(`
    <div class="mk-hero"><div class="mk-slides">${slides.map((x, i) => `<a class="mk-slide ${i ? '' : 'on'}" href="${x.href}" style="background:${x.bg}"><div><span class="k">${x.k}</span><h2>${esc(x.h)}</h2><p>${x.p}</p><span class="mk-btn w">${x.cta}</span></div><div>${x.img ? `<img src="${esc(x.img)}" alt="">` : ''}</div></a>`).join('')}
      <div class="mk-dots">${slides.map((x, i) => `<button type="button" data-sl="${i}" class="${i ? '' : 'on'}" aria-label="${i + 1}"></button>`).join('')}</div></div>
      <div class="mk-side">${tiles.map((t) => `<a class="mk-tile" href="${t.href}" style="background:${t.bg};color:${t.c}"><div><h3>${t.h}</h3><p>${t.p}</p></div><span class="mk-btn sm" style="align-self:flex-start;background:${t.c};color:#fff !important">${T('Découvrir', 'Discover')}</span>${t.img ? `<img src="${esc(t.img)}" alt="">` : ''}</a>`).join('')}</div></div>
    <div class="mk-cats">${info.categories.map((c) => `<a class="mk-cat" href="#boutique/c/${c.id}"><span>${ic(catIcon(c.name))}</span>${esc(tx(c.name))}<small>${c.n}</small></a>`).join('')}</div>
    ${sec(`${icS('bolt', 'color:var(--o);width:26px;height:26px')}${T('Ventes flash', 'Flash sales')}`, flash, '#boutique/c/all?deals=1', flashEnds ? `<span style="color:var(--mut);font-size:14px">${T('se terminent dans', 'end in')}</span>${cdHtml(flashEnds)}` : '')}
    ${sec(T('Les mieux notés', 'Top rated'), top, '#boutique/c/all?sort=rating')}
    <div class="mk-trust"><div><span class="i">${ic('shield')}</span><span><b>${T('Garantie écrite', 'Written warranty')}</b>${T('Jusqu\'à 12 mois', 'Up to 12 months')}</span></div><div><span class="i">${ic('alert')}</span><span><b>${T('Défauts affichés', 'Defects shown')}</b>${T('Pas de mauvaise surprise', 'No bad surprises')}</span></div>
      <div><span class="i">${ic('truck')}</span><span><b>${money(s.delivery_fee_city)} ${T(`partout à ${s.city}`, `anywhere in ${s.city}`)}</b>${T('Tous les quartiers, même prix', 'Every area, same price')}</span></div><div><span class="i">${ic('phone')}</span><span><b>MoMo · Orange Money</b>${T('ou paiement à la livraison', 'or pay on delivery')}</span></div></div>
    ${sec(T('Reconditionnés garantis', 'Certified refurbished'), refurb, '#boutique/c/all?cond=reconditionne')}
    ${sec(T('Réseau pour bureaux et maisons', 'Networking for offices and homes'), network, '#boutique/c/all?q=reseau')}
    ${sec(T('Nouveautés', 'New arrivals'), fresh, '#boutique/c/all?sort=new')}
    <section class="mk-sec"><div class="mk-sech"><h2>${T('Tout le catalogue', 'Full catalogue')}</h2><a href="#boutique/c/all">${T('Filtrer', 'Filter')}${ic('next')}</a></div><div class="mk-grid">${all.slice(0, 20).map(card).join('')}</div>
      <p style="text-align:center;margin-top:16px"><a class="mk-btn line" href="#boutique/c/all">${T(`Voir les ${all.length} articles`, `See all ${all.length} items`)}</a></p></section>`, { active: 'home' });
  wireShell();
  const sl = [...root.querySelectorAll('.mk-slide')]; const dots = [...root.querySelectorAll('[data-sl]')]; let cur = 0;
  const show = (k) => { cur = k; sl.forEach((x, i) => x.classList.toggle('on', i === k)); dots.forEach((x, i) => x.classList.toggle('on', i === k)); };
  dots.forEach((d) => (d.onclick = (e) => { e.preventDefault(); show(Number(d.dataset.sl)); }));
  if (sl.length > 1) slideTimer = setInterval(() => { if (!root.isConnected || !here()) return clearInterval(slideTimer); show((cur + 1) % sl.length); }, 5500);
}

// ---------- Catalogue with filters ----------
function catalogue() {
  const base = info.items.filter((i) => !filt.cat || String(i.category_id) === String(filt.cat));
  const brands = {}; for (const i of base) if (i.brand) brands[i.brand] = (brands[i.brand] || 0) + 1;
  const cc = {}; for (const i of base) cc[i.condition] = (cc[i.condition] || 0) + 1;
  const net = /^(r[ée]seau|network)$/i.test(filt.q);
  const title = net ? T('Réseau : routeurs, Wi-Fi, switchs', 'Networking: routers, Wi-Fi, switches') : filt.q ? `${T('Résultats pour', 'Results for')} « ${esc(filt.q)} »` : filt.deals ? T('Promotions', 'Deals') : filt.cat ? esc(catName(filt.cat)) : T('Tout le catalogue', 'Full catalogue');
  root.innerHTML = shell(`<div class="mk-crumbs"><a href="#boutique">${T('Accueil', 'Home')}</a>${ic('next')}<span>${title}</span></div>
    <div class="mk-sech"><h2>${title}</h2><button class="mk-btn sm line mk-sheetbtn" id="mk-fopen" type="button" style="margin-left:auto">${ic('filter')}${T('Filtres', 'Filters')}</button></div>
    <div class="mk-cats" style="margin-bottom:16px">${info.categories.map((c) => `<a class="mk-cat ${String(filt.cat) === String(c.id) ? 'on' : ''}" href="#boutique/c/${c.id}"><span>${ic(catIcon(c.name))}</span>${esc(tx(c.name))}<small>${c.n}</small></a>`).join('')}</div>
    <div class="mk-cat-layout"><aside class="mk-filters" id="mk-filters">
      <div class="mk-sheetbtn" style="justify-content:space-between;align-items:center;width:100%;margin-bottom:8px"><b style="font-size:18px">${T('Filtres', 'Filters')}</b><button class="mk-btn sm ghost" id="mk-fclose" type="button">${ic('x')}</button></div>
      <h4 style="margin-top:0">${T('Prix (FCFA)', 'Price (FCFA)')}</h4><div class="mk-range"><input type="number" inputmode="numeric" id="f-min" placeholder="${T('de', 'from')}" value="${esc(filt.min)}"><input type="number" inputmode="numeric" id="f-max" placeholder="${T('à', 'to')}" value="${esc(filt.max)}"></div>
      <h4>${T('État', 'Condition')}</h4>${CONDITION_KEYS.filter((k) => cc[k]).map((k) => `<label><input type="checkbox" data-fc="${k}" ${filt.conds.includes(k) ? 'checked' : ''}>${esc(condLabel(k, lang))}<small>${cc[k]}</small></label>`).join('')}
      <h4>${T('Offres', 'Offers')}</h4><label><input type="checkbox" id="f-deals" ${filt.deals ? 'checked' : ''}>${T('En promotion', 'On sale')}</label><label><input type="checkbox" id="f-war" ${filt.warranty ? 'checked' : ''}>${T('Avec garantie', 'With warranty')}</label>
      <label><input type="checkbox" id="f-stock" ${filt.stock ? 'checked' : ''}>${T('Disponible maintenant', 'Available now')}</label><label><input type="checkbox" id="f-rate" ${filt.rating ? 'checked' : ''}>${T('Note 4 et plus', 'Rated 4 and up')}</label>
      ${Object.keys(brands).length ? `<h4>${T('Marque', 'Brand')}</h4>${Object.entries(brands).sort((a, b) => b[1] - a[1]).map(([b, n]) => `<label><input type="checkbox" data-fb="${esc(b)}" ${filt.brands.includes(b) ? 'checked' : ''}>${esc(tx(b))}<small>${n}</small></label>`).join('')}` : ''}
      <button class="mk-btn sm ghost full" id="f-reset" type="button" style="margin-top:12px">${ic('refresh')}${T('Effacer les filtres', 'Clear filters')}</button>
      <button class="mk-btn full mk-sheetbtn" id="f-apply" type="button" style="margin-top:8px"></button></aside>
    <div><div class="mk-sorts">${[['pop', T('Populaires', 'Popular')], ['asc', T('Moins chers', 'Cheapest')], ['desc', T('Plus chers', 'Most expensive')], ['new', T('Nouveautés', 'Newest')], ['rating', T('Mieux notés', 'Top rated')], ['off', T('Grosses remises', 'Biggest discounts')]].map(([k, l]) => `<button type="button" data-sort="${k}" class="${filt.sort === k ? 'on' : ''}">${l}</button>`).join('')}<span id="mk-n"></span></div>
      <div class="mk-grid" id="mk-grid"></div></div></div>`, { active: 'cat' });
  wireShell();
  const F = root.querySelector('#mk-filters');
  const draw = () => {
    const qq = net ? '' : filt.q.toLowerCase(); const min = Number(filt.min) || 0; const max = Number(filt.max) || Infinity;
    let list = base.filter((i) => (!qq || `${i.name} ${enText(i.name)} ${i.brand} ${i.category} ${enText(i.category || '')}`.toLowerCase().includes(qq)) && (!net || isNet(i))
      && (!filt.conds.length || filt.conds.includes(i.condition)) && (!filt.brands.length || filt.brands.includes(i.brand)) && i.price >= min && i.price <= max
      && (!filt.stock || i.available > 0) && (!filt.warranty || i.warranty_months > 0) && (!filt.rating || i.rating >= 4) && (!filt.deals || i.was_price));
    const so = { asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price, new: (a, b) => String(b.created_at).localeCompare(String(a.created_at)), rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews, off: (a, b) => pct(b) - pct(a) }[filt.sort];
    if (so) list = list.slice().sort(so);
    list = list.filter((i) => i.available > 0).concat(list.filter((i) => i.available <= 0));
    root.querySelector('#mk-n').textContent = `${list.length} ${T(list.length > 1 ? 'articles' : 'article', list.length > 1 ? 'items' : 'item')}`;
    root.querySelector('#f-apply').textContent = T(`Voir ${list.length} articles`, `Show ${list.length} items`);
    const g = root.querySelector('#mk-grid');
    g.innerHTML = list.map(card).join('') || `<div class="mk-empty" style="grid-column:1/-1">${ic('search')}<p>${T('Aucun article ne correspond. Essayez d\'enlever un filtre.', 'Nothing matches. Try removing a filter.')}</p></div>`;
    wireCards(g); tick();
  };
  root.querySelectorAll('[data-sort]').forEach((b) => (b.onclick = () => { filt.sort = b.dataset.sort; root.querySelectorAll('[data-sort]').forEach((x) => x.classList.toggle('on', x === b)); draw(); }));
  root.querySelectorAll('[data-fc]').forEach((c) => (c.onchange = () => { filt.conds = [...root.querySelectorAll('[data-fc]:checked')].map((x) => x.dataset.fc); draw(); }));
  root.querySelectorAll('[data-fb]').forEach((c) => (c.onchange = () => { filt.brands = [...root.querySelectorAll('[data-fb]:checked')].map((x) => x.dataset.fb); draw(); }));
  for (const [id, k] of [['f-deals', 'deals'], ['f-war', 'warranty'], ['f-stock', 'stock']]) root.querySelector('#' + id).onchange = (e) => { filt[k] = e.target.checked; draw(); };
  root.querySelector('#f-rate').onchange = (e) => { filt.rating = e.target.checked ? 4 : 0; draw(); };
  let t; for (const [id, k] of [['f-min', 'min'], ['f-max', 'max']]) root.querySelector('#' + id).oninput = (e) => { clearTimeout(t); t = setTimeout(() => { filt[k] = e.target.value; draw(); }, 300); };
  root.querySelector('#f-reset').onclick = () => go('#boutique/c/' + (filt.cat || 'all'));
  root.querySelector('#mk-fopen').onclick = () => F.classList.add('open');
  root.querySelector('#mk-fclose').onclick = () => F.classList.remove('open');
  root.querySelector('#f-apply').onclick = () => { F.classList.remove('open'); window.scrollTo(0, 0); };
  draw();
}

// ---------- Product ----------
function conditionBox(it) {
  const c = CONDITIONS[it.condition] || {}; const defs = it.defects || [];
  const tone = it.condition === 'pieces' ? 'rd' : nDefects(it) ? 'w' : 'ok';
  const groups = Object.keys(DEFECT_GROUPS).map((g) => [g, defs.filter((k) => DEFECTS[k]?.g === g)]).filter(([, l]) => l.length);
  const li = (cls, icon, text) => `<li class="${cls}">${ic(icon)}<span>${esc(text)}</span></li>`;
  return `<div class="mk-condbox ${tone}"><h3>${T('État', 'Condition')} : ${esc(condTxt(it))}</h3><p>${esc(c[`hint_${lang}`] || '')}</p>
    ${it.condition === 'pieces' ? `<ul>${li('rd', 'alert', T('Vendu pour pièces : l\'appareil ne fonctionne pas comme il faut. Idéal pour un réparateur ou pour récupérer des pièces.', 'Sold for parts: the device does not work properly. Ideal for repairers or to recover parts.'))}</ul>` : ''}
    ${groups.map(([g, l]) => `<h4>${esc(DEFECT_GROUPS[g][lang])}</h4><ul>${l.map((k) => li(it.condition === 'pieces' && g !== 'box' ? 'rd' : 'w', g === 'box' ? 'minus' : 'alert', defectLabel(k, lang))).join('')}</ul>`).join('')}
    ${it.defects_note ? `<h4>${T('À savoir aussi', 'Also note')}</h4><ul>${li('w', 'alert', tx(it.defects_note))}</ul>` : ''}
    ${!nDefects(it) && it.condition !== 'pieces' ? `<ul>${li('ok', 'check', T('Aucun défaut constaté : tout a été testé et fonctionne.', 'No defects found: everything was tested and works.'))}</ul>` : ''}
    ${it.defect_photos?.length ? `<h4>${ic('camera')} ${T('Les défauts en photo', 'The defects in pictures')}</h4><div class="mk-dph">${it.defect_photos.map((d, i) => `<button type="button" data-zoom="${i}"><img src="${esc(d.src)}" alt="${esc(tx(d.note || ''))}" loading="lazy">${d.note ? `<span>${esc(tx(d.note))}</span>` : ''}</button>`).join('')}</div>` : ''}</div>`;
}
async function productPage(id, q = {}) {
  let it;
  try { it = await call('GET', `/api/store/items/${id}`); } catch (e) { root.innerHTML = shell(`<div class="mk-empty"><b>${esc(e.message)}</b><p><a class="mk-btn" href="#boutique">${T('Voir les autres articles', 'See other items')}</a></p></div>`); wireShell(); return; }
  const live = byId()[id]; if (live) Object.assign(live, { price: it.price, available: it.available });
  const off = pct(it); const s = info.shop; const name = tx(it.name); const fav = favs().has(it.id);
  const related = info.items.filter((i) => i.category_id === it.category_id && i.id !== it.id && i.available > 0).slice(0, 10);
  const desc = lang === 'en' ? (it.description_en || '') : it.description;
  const photos = it.photos.length ? it.photos : [''];
  const tabsel = q.tab || 'desc';
  const canOffer = it.condition !== 'neuf' && it.available > 0 && !it.offer;
  root.innerHTML = shell(`<div class="mk-crumbs"><a href="#boutique">${T('Accueil', 'Home')}</a>${ic('next')}<a href="#boutique/c/${it.category_id}">${esc(tx(it.category || ''))}</a>${ic('next')}<span>${esc(name)}</span></div>
    <div class="mk-prod">
      <div class="mk-gal"><div class="mk-thumbs">${photos.map((p, i) => `<button type="button" data-th="${i}" class="${i ? '' : 'on'}"><img src="${esc(p)}" alt=""></button>`).join('')}</div>
        <div class="mk-big"><img id="mk-bigimg" src="${esc(photos[0])}" alt="${esc(name)}"><span class="mk-badges">${off ? `<span class="mk-b o">−${off} %</span>` : ''}${it.deal ? `<span class="mk-b y">${T('Prix du jour', 'Deal of the day')}</span>` : ''}</span>
          <button class="mk-heart ${fav ? 'on' : ''}" data-fav="${it.id}" aria-label="${T('Favori', 'Favourite')}" style="top:12px;right:12px">${ic('heart')}</button></div></div>
      <div class="mk-info"><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="mk-tag ${CONDITIONS[it.condition]?.tone || ''}">${esc(condTxt(it))}</span>${it.brand ? `<span class="mk-tag">${esc(tx(it.brand))}</span>` : ''}${it.origin ? `<span class="mk-tag">${ic('plane')} ${esc(tx(it.origin))}</span>` : ''}</div>
        <h1>${esc(name)}</h1>
        <a href="#" id="mk-gorev" class="mk-rate" style="font-size:14px">${it.reviews ? `${stars(it.rating)} <b>${rnum(it.rating)}</b> · ${it.reviews} ${T('avis', it.reviews > 1 ? 'reviews' : 'review')}` : T('Pas encore d\'avis', 'No reviews yet')}${it.comments ? ` · ${it.comments} ${T('questions et offres', 'questions and offers')}` : ''}</a>
        ${conditionBox(it)}
        ${it.specs.length ? `<div class="mk-panel" style="margin-top:12px"><h3 style="margin:0 0 6px;font-size:16px">${T('Caractéristiques principales', 'Key specifications')}</h3><table class="mk-specs">${it.specs.slice(0, 6).map(([k, v]) => `<tr><td>${esc(tx(k))}</td><td>${esc(tx(v))}</td></tr>`).join('')}</table></div>` : ''}</div>
      <aside class="mk-buy"><div class="mk-panel" style="display:grid;gap:10px">
        <div class="mk-price"><b class="${it.was_price ? 'd' : ''}">${money(it.price)}</b>${it.was_price ? `<s>${money(it.was_price)}</s>` : it.new_price > it.price ? `<s>${T('Neuf', 'New')} ${money(it.new_price)}</s>` : ''}</div>
        ${off ? `<div class="sv">${T(`Vous économisez ${money((it.was_price || it.new_price) - it.price)}`, `You save ${money((it.was_price || it.new_price) - it.price)}`)}</div>` : ''}
        ${it.offer ? `<div class="mk-okbox" style="padding:10px 12px">${T('Votre offre a été acceptée : ce prix est réservé pour vous.', 'Your offer was accepted: this price is reserved for you.')}</div>` : ''}
        ${it.promo_ends && it.was_price ? `<div class="mk-dealbox">${ic(it.deal ? 'bolt' : 'clock')}${it.deal ? T('Prix du jour, fin dans', 'Deal of the day, ends in') : T('Vente flash, fin dans', 'Flash sale, ends in')} ${cdHtml(it.promo_ends)}</div>` : ''}
        <div class="mk-cond ${it.available > 3 ? 'ok' : 'w'}">${ic(it.available > 0 ? 'check' : 'x')}${stockTxt(it.available)}</div>
        <div data-addw="${it.id}">${addBtn(it)}</div>
        <button class="mk-btn o full" id="mk-buy" ${it.available > 0 ? '' : 'disabled'}>${T('Acheter maintenant', 'Buy now')}</button>
        ${canOffer ? `<button class="mk-btn line full" id="mk-offer">${ic('tag')}${T('Faire une offre de prix', 'Make a price offer')}</button>` : ''}
        <div class="mk-contact"><button class="mk-btn line" type="button" id="mk-chat">${ic('chat')}${T('Écrire', 'Message')}</button><button class="mk-btn line" type="button" id="mk-call">${ic('phone')}${T('Appeler', 'Call')}</button></div>
        ${s.whatsapp ? `<a class="mk-btn wa full" id="mk-wa" target="_blank" rel="noopener" href="${waLink(T(`Bonjour, je suis intéressé(e) par « ${it.name} » à ${money(it.price)}. Est-il toujours disponible ?`, `Hello, I am interested in "${name}" at ${money(it.price)}. Is it still available?`) + `\n${itemUrl(it.id)}`)}">${ic('wa')}WhatsApp</a>` : ''}</div>
        <div class="mk-panel"><div class="mk-li">${ic('truck')}<span><b>${T(`Livraison à ${s.city}`, `Delivery in ${s.city}`)} : ${money(s.delivery_fee_city)}</b><br>${T('Tous les quartiers, le jour et à l\'heure que vous choisissez', 'Every area, on the day and time you choose')}</span></div>
          <div class="mk-li">${ic('pin')}<span>${T('Retrait gratuit en boutique', 'Free pickup in store')}<br><small style="color:var(--mut)">${esc(s.pickup_address || '')}</small></span></div>
          ${it.warranty_months ? `<div class="mk-li">${ic('shield')}<span>${T(`Garantie ${it.warranty_months} mois en boutique`, `${it.warranty_months}-month warranty in store`)}</span></div>` : ''}
          <div class="mk-li">${ic('phone')}<span>MTN MoMo, Orange Money${s.cod ? T(' ou à la livraison', ' or on delivery') : ''}</span></div></div></aside></div>
    <div class="mk-tabs" id="mk-tabs">${[['desc', T('Description', 'Description')], ['specs', T('Caractéristiques', 'Specifications')], ['rev', `${T('Avis', 'Reviews')} <small>${it.reviews || ''}</small>`], ['qa', `${T('Questions et offres', 'Questions and offers')} <small>${it.comments || ''}</small>`]].map(([k, l]) => `<button type="button" data-tab="${k}" class="${tabsel === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div id="mk-tab"></div>
    ${related.length ? `<section class="mk-sec" style="margin-top:26px"><div class="mk-sech"><h2>${T('Articles similaires', 'Similar items')}</h2></div><div class="mk-row">${related.map(card).join('')}</div></section>` : ''}`,
  { bar: `<div class="mk-buybar"><div><b style="font-size:19px">${money(it.price)}</b>${it.was_price ? `<br><s style="color:var(--mut);font-size:12px">${money(it.was_price)}</s>` : ''}</div><button class="mk-btn line sm" id="mk-chat2" style="flex:none;padding:0 12px" aria-label="${T('Écrire à la boutique', 'Message the shop')}">${ic('chat')}</button>${canOffer ? `<button class="mk-btn line sm" id="mk-offer2" style="flex:none">${T('Offre', 'Offer')}</button>` : ''}<button class="mk-btn o" id="mk-buy2" ${it.available > 0 ? '' : 'disabled'}>${T('Acheter', 'Buy')}</button></div>` });
  wireShell(); if (!q.tab) window.scrollTo(0, 0);
  const dph = it.defect_photos || [];
  const zoom = (i) => {
    document.querySelector('.mk-lb')?.remove();
    const d = dph[i]; const lb = document.createElement('div'); lb.className = 'mk-lb'; lb.setAttribute('role', 'dialog');
    lb.innerHTML = `<button class="x" type="button" aria-label="${T('Fermer', 'Close')}">${ic('x')}</button><img src="${esc(d.src)}" alt=""><p>${esc(tx(d.note || ''))}</p>${dph.length > 1 ? `<div class="nav"><button type="button" data-n="-1" aria-label="${T('Précédente', 'Previous')}" style="font-size:22px">‹</button><span style="align-self:center">${i + 1} / ${dph.length}</span><button type="button" data-n="1" aria-label="${T('Suivante', 'Next')}" style="font-size:22px">›</button></div>` : ''}`;
    lb.onclick = (e) => { const n = e.target.closest('[data-n]'); if (n) return zoom((i + Number(n.dataset.n) + dph.length) % dph.length); if (e.target === lb || e.target.closest('.x')) lb.remove(); };
    root.appendChild(lb);
  };
  root.querySelectorAll('[data-zoom]').forEach((b) => (b.onclick = () => zoom(Number(b.dataset.zoom))));
  root.querySelectorAll('[data-th]').forEach((b) => (b.onclick = () => { root.querySelector('#mk-bigimg').src = photos[Number(b.dataset.th)]; root.querySelectorAll('[data-th]').forEach((x) => x.classList.toggle('on', x === b)); }));
  const buy = () => { if (!inCart(it.id)) addToCart(it.id, 1); go('#boutique/panier'); };
  root.querySelector('#mk-buy').onclick = buy; root.querySelector('#mk-buy2').onclick = buy;
  const showTab = async (k) => {
    root.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('on', x.dataset.tab === k));
    const box = root.querySelector('#mk-tab');
    if (k === 'desc') box.innerHTML = `<div class="mk-panel" style="max-width:820px">${desc ? `<p style="margin:0 0 10px;font-size:16px">${esc(desc)}</p>` : ''}${conditionBox(it)}</div>`;
    else if (k === 'specs') box.innerHTML = `<div class="mk-panel" style="max-width:820px">${it.specs.length ? `<table class="mk-specs">${it.specs.map(([a, b]) => `<tr><td>${esc(tx(a))}</td><td>${esc(tx(b))}</td></tr>`).join('')}</table>` : T('Pas de caractéristiques détaillées.', 'No detailed specifications.')}${it.origin ? `<p style="margin:10px 0 0;color:var(--mut)">${T('Provenance', 'Origin')} : ${esc(tx(it.origin))}</p>` : ''}</div>`;
    else await reviewsTab(box, it, k);
  };
  root.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
  root.querySelector('#mk-gorev').onclick = (e) => { e.preventDefault(); showTab('rev'); root.querySelector('#mk-tabs').scrollIntoView({ behavior: 'smooth' }); };
  const offer = () => showTab('qa').then(() => { root.querySelector('[data-kind=offer]')?.click(); root.querySelector('#mk-tabs').scrollIntoView({ behavior: 'smooth' }); });
  const openChat = () => chatModal(it);
  root.querySelector('#mk-chat')?.addEventListener('click', openChat); root.querySelector('#mk-chat2')?.addEventListener('click', openChat);
  root.querySelector('#mk-call')?.addEventListener('click', () => netCall(it));
  root.querySelector('#mk-wa')?.addEventListener('click', () => { if (signedIn()) call('POST', `/api/store/chat/${it.id}`, { kind: 'whatsapp' }).catch(() => {}); });
  if (q.chat) setTimeout(openChat, 300);
  root.querySelector('#mk-offer')?.addEventListener('click', offer); root.querySelector('#mk-offer2')?.addEventListener('click', offer);
  await showTab(tabsel);
  if (q.tab) root.querySelector('#mk-tabs').scrollIntoView();
}

async function reviewsTab(box, it, k) {
  box.innerHTML = '<div class="mk-empty">…</div>';
  let d; try { d = await call('GET', `/api/store/items/${it.id}/reviews`); } catch (e) { box.innerHTML = `<p class="mk-err">${esc(e.message)}</p>`; return; }
  const when = (iso) => new Date(iso).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' });
  const reply = (x) => (x.reply ? `<div class="mk-reply"><b>${esc(info.shop.name)}</b> · ${when(x.reply_at || x.created_at)}<br>${esc(x.reply)}</div>` : '');
  const verified = (x) => (x.verified ? `<span class="mk-tag g">${ic('check')}${T('Achat vérifié', 'Verified purchase')}</span>` : '');
  if (k === 'rev') {
    const rv = d.rows.filter((x) => x.kind === 'review'); const dist = [5, 4, 3, 2, 1].map((n) => [n, rv.filter((x) => x.rating === n).length]);
    box.innerHTML = `<div class="mk-rv"><div class="mk-rvsum"><div class="big">${rv.length ? rnum(it.rating) : '–'}</div>${stars(it.rating)}<div style="color:var(--mut);font-size:14px;margin:4px 0 10px">${rv.length} ${T('avis de clients', 'customer reviews')}</div>
      <div class="mk-bars">${dist.map(([n, c]) => `<div><span>${n}★</span><i><b style="width:${rv.length ? (c / rv.length) * 100 : 0}%"></b></i><span>${c}</span></div>`).join('')}</div>
      <div style="margin-top:14px">${d.can_review && !rv.some((x) => x.mine) ? `<button class="mk-btn full" id="mk-wr">${ic('star')}${T('Donner mon avis', 'Write a review')}</button>` : `<p style="font-size:13px;color:var(--mut);margin:0">${T('Seuls les clients qui ont acheté cet article peuvent le noter.', 'Only customers who bought this item can rate it.')}</p>`}</div></div>
      <div>${rv.map((x) => `<div class="mk-msg"><div class="h"><b>${esc(x.author)}</b>${stars(x.rating)}${verified(x)}<time>${when(x.created_at)}</time></div>${x.body ? `<p>${esc(x.body)}</p>` : ''}${reply(x)}</div>`).join('') || `<div class="mk-empty">${ic('star')}<p>${T('Aucun avis pour le moment.', 'No reviews yet.')}</p></div>`}</div></div>`;
    box.querySelector('#mk-wr')?.addEventListener('click', () => reviewForm(it));
    return;
  }
  const qa = d.rows.filter((x) => x.kind !== 'review');
  const stl = { pending: T('en attente', 'pending'), accepted: T('acceptée', 'accepted'), refused: T('refusée', 'declined'), used: T('acceptée', 'accepted') };
  const offerTxt = (x) => (x.kind !== 'offer' ? '' : `<span class="mk-pill ${['accepted', 'used'].includes(x.offer_status) ? 'ok' : x.offer_status === 'refused' ? 'r' : 'o'}">${x.offer_price ? `${T('Offre', 'Offer')} ${money(x.offer_price)}` : T('Offre de prix', 'Price offer')} · ${stl[x.offer_status]}</span>`);
  const canOffer = it.condition !== 'neuf' && !it.offer && it.available > 0;
  box.innerHTML = `<div style="max-width:860px"><div class="mk-panel" style="margin-bottom:14px"><div class="mk-seg" style="margin-bottom:10px"><button type="button" data-kind="question" class="on">${ic('chat')}${T('Question ou commentaire', 'Question or comment')}</button>${canOffer ? `<button type="button" data-kind="offer">${ic('tag')}${T('Faire une offre de prix', 'Make a price offer')}</button>` : ''}</div>
    <form class="mk-form" id="mk-qf"><div id="mk-offerw" style="display:grid;gap:4px"><label>${T('Votre prix (FCFA)', 'Your price (FCFA)')}<input name="offer_price" type="number" inputmode="numeric" placeholder="${Math.round((it.price * 0.9) / 1000) * 1000}"></label><small style="color:var(--mut)">${T(`Prix affiché : ${money(it.price)}. La boutique accepte ou refuse. Si elle accepte, ce prix vous est réservé dans votre panier.`, `Listed price: ${money(it.price)}. The shop accepts or declines. If accepted, the price is reserved for you in your cart.`)}</small></div>
      <label><span id="mk-qlabel">${T('Votre message', 'Your message')}</span><textarea name="body" rows="3" placeholder="${T('Ex. : la batterie tient combien de temps ? Est-il débloqué ?', 'E.g. how long does the battery last? Is it unlocked?')}"></textarea></label>
      <p class="mk-err" id="mk-qerr" hidden></p><div><button class="mk-btn">${T('Publier', 'Post')}</button> ${signedIn() ? '' : `<small style="color:var(--mut);margin-left:8px">${T('Connexion par SMS demandée.', 'SMS sign-in required.')}</small>`}</div></form></div>
    ${qa.map((x) => `<div class="mk-msg"><div class="h"><b>${esc(x.author)}</b>${offerTxt(x)}${verified(x)}${x.mine ? `<span class="mk-tag">${T('Vous', 'You')}</span>` : ''}<time>${when(x.created_at)}</time></div>${x.body ? `<p>${esc(x.body)}</p>` : ''}${reply(x)}</div>`).join('') || `<div class="mk-empty">${ic('chat')}<p>${T('Pas encore de question. Soyez le premier !', 'No questions yet. Be the first!')}</p></div>`}</div>`;
  let kind = 'question';
  const ow = box.querySelector('#mk-offerw'); ow.style.display = 'none';
  box.querySelectorAll('[data-kind]').forEach((b) => (b.onclick = () => { kind = b.dataset.kind; box.querySelectorAll('[data-kind]').forEach((x) => x.classList.toggle('on', x === b)); ow.style.display = kind === 'offer' ? 'grid' : 'none'; box.querySelector('#mk-qlabel').textContent = kind === 'offer' ? T('Message (facultatif)', 'Message (optional)') : T('Votre message', 'Your message'); if (kind === 'offer') box.querySelector('[name=offer_price]').focus(); }));
  box.querySelector('#mk-qf').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target; const err = box.querySelector('#mk-qerr'); err.hidden = true;
    if (!signedIn() && !(await loginModal(T('Connectez-vous pour publier.', 'Sign in to post.')))) return;
    try { await call('POST', `/api/store/items/${it.id}/reviews`, { kind, body: f.body.value, offer_price: kind === 'offer' ? f.offer_price.value : undefined }); toast(kind === 'offer' ? T('Offre envoyée : la boutique vous répond vite', 'Offer sent: the shop will reply soon') : T('Message publié', 'Message posted')); await loadInfo(); reviewsTab(box, it, 'qa'); }
    catch (x) { err.textContent = x.message; err.hidden = false; }
  };
}
function reviewForm(it) {
  let rating = 5;
  const m = modal(`<h2>${T('Votre avis', 'Your review')}</h2><p style="color:var(--mut);margin:0 0 12px">${esc(tx(it.name))}</p><form class="mk-form" id="mk-rf"><div class="mk-starpick">${[1, 2, 3, 4, 5].map((k) => `<button type="button" data-st="${k}">${ic('star', 'on')}</button>`).join('')}</div>
    <label>${T('Votre commentaire', 'Your comment')}<textarea name="body" rows="4" placeholder="${T('Qu\'avez-vous pensé de l\'appareil et du service ?', 'What did you think of the device and the service?')}"></textarea></label><p class="mk-err" id="mk-rerr" hidden></p><button class="mk-btn full">${T('Publier mon avis', 'Post my review')}</button></form>`);
  const paint = () => m.querySelectorAll('[data-st] svg').forEach((sv, i) => sv.classList.toggle('on', i < rating));
  m.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => { rating = Number(b.dataset.st); paint(); }));
  m.querySelector('#mk-rf').onsubmit = async (e) => {
    e.preventDefault();
    try { await call('POST', `/api/store/items/${it.id}/reviews`, { kind: 'review', rating, body: e.target.body.value }); m.close(); toast(T('Merci pour votre avis !', 'Thank you for your review!')); await loadInfo(); go(`#boutique/a/${it.id}?tab=rev`); }
    catch (x) { const er = m.querySelector('#mk-rerr'); er.textContent = x.message; er.hidden = false; }
  };
}

// ---------- Modals and sign-in ----------
function modal(html) {
  const w = document.createElement('div'); w.className = 'mk-modal';
  w.innerHTML = `<div role="dialog" aria-modal="true"><button class="x" type="button" aria-label="${T('Fermer', 'Close')}">${ic('x')}</button>${html}</div>`;
  (root.querySelector('.mk') || root).append(w);
  w.close = () => { w.remove(); w.onclose?.(); };
  w.querySelector('.x').onclick = () => w.close(); w.onclick = (e) => { if (e.target === w) w.close(); };
  return w;
}
// ---------- Internet voice call to the shop about one article ----------
async function netCall(it) {
  if (!signedIn() && !(await loginModal(T('Connectez-vous pour appeler la boutique par internet : gratuit, sans crédit d\'appel.', 'Sign in to call the shop over the internet: free, no call credit.')))) return;
  let ice = []; try { ice = (await call('GET', '/api/store/ice')).iceServers; } catch {}
  let id = null;
  voiceCall({ role: 'caller', title: info.shop.name, sub: tx(it.name), photo: it.photo || it.photos?.[0], iceServers: ice, L: T,
    send: async (desc) => { id = (await call('POST', '/api/store/calls', { product_id: it.id, offer: { type: desc.type, sdp: desc.sdp } })).id; },
    status: () => call('GET', `/api/store/calls/${id}`),
    hangup: () => (id ? call('POST', `/api/store/calls/${id}/end`, {}) : Promise.resolve()) });
}
const callTxt = (x) => { const b = x.body || ''; if (b.startsWith('ok:')) { const s = Number(b.slice(3)); return `${T('Appel internet', 'Internet call')} · ${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`; }
  return b === 'missed' ? T('Appel manqué : la boutique vous rappelle', 'Missed call: the shop will call you back') : b === 'declined' ? T('Appel refusé (boutique occupée)', 'Call declined (shop busy)') : T('Vous avez appelé la boutique', 'You called the shop'); };

// ---------- Chat with the shop about one article ----------
let chatTimer = null;
async function chatModal(it) {
  if (!signedIn() && !(await loginModal(T('Connectez-vous pour écrire à la boutique : elle vous répond ici et vous gardez la conversation.', 'Sign in to message the shop: it answers here and you keep the conversation.')))) return;
  const m = modal(`<div class="mk-chat"><div style="display:flex;gap:8px;align-items:stretch;padding-right:40px"><a class="mk-chat-it" style="flex:1;padding-right:8px" href="#boutique/a/${it.id}"><img src="${esc(it.photo || it.photos?.[0] || '')}" alt=""><div><b>${esc(tx(it.name))}</b><span>${money(it.price)}</span></div></a><button class="mk-btn line" type="button" id="mk-ccall" aria-label="${T('Appeler par internet', 'Internet call')}" style="height:auto;padding:0 14px">${ic('phone')}</button></div>
    <div class="mk-chat-msgs" id="mk-cm"><div class="mk-chat-sys">…</div></div>
    <form class="mk-chat-f" id="mk-cf"><textarea name="body" rows="1" maxlength="1500" placeholder="${T('Votre message : disponibilité, état, prix…', 'Your message: availability, condition, price…')}" required></textarea><button class="mk-btn" aria-label="${T('Envoyer', 'Send')}">${ic('plane')}</button></form>
    <p class="mk-chat-note">${T('La boutique voit l\'article dont vous parlez. Réponse en général dans l\'heure, pendant les heures d\'ouverture.', 'The shop sees which item you mean. Usually answered within the hour during opening hours.')}</p></div>`);
  m.classList.add('chat');
  const box = m.querySelector('#mk-cm'); let last = -1;
  const time = (iso) => new Date(iso).toLocaleString(loc(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const draw = (msgs) => {
    if (msgs.length === last) return; last = msgs.length;
    box.innerHTML = (msgs.map((x) => x.kind === 'call' ? `<div class="mk-chat-sys">${ic('phone')} ${callTxt(x)} · ${time(x.created_at)}</div>`
      : x.kind === 'whatsapp' ? `<div class="mk-chat-sys">${ic('wa')} ${T('Vous avez écrit sur WhatsApp', 'You wrote on WhatsApp')} · ${time(x.created_at)}</div>`
      : `<div class="mk-bub ${x.sender === 'shop' ? 'in' : 'out'}">${x.sender === 'shop' ? `<small>${esc(info.shop.name)}</small>` : ''}${esc(x.body).replace(/\n/g, '<br>')}<time>${time(x.created_at)}${x.sender === 'customer' && x.read ? ' · ' + T('lu', 'read') : ''}</time></div>`).join(''))
      || `<div class="mk-chat-sys">${T('Posez votre question sur cet article. La boutique vous répond ici.', 'Ask your question about this item. The shop answers here.')}</div>`;
    box.scrollTop = box.scrollHeight;
  };
  const load = async () => { try { draw(await call('GET', `/api/store/chat/${it.id}`)); } catch {} };
  await load(); clearInterval(chatTimer); chatTimer = setInterval(() => { if (!document.body.contains(m)) return clearInterval(chatTimer); load(); }, 4000);
  m.querySelector('#mk-ccall').onclick = () => netCall(it);
  const f = m.querySelector('#mk-cf'); f.body.focus();
  f.body.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
  f.onsubmit = async (e) => {
    e.preventDefault(); const v = f.body.value.trim(); if (!v) return; const b = f.querySelector('button'); b.disabled = true;
    try { await call('POST', `/api/store/chat/${it.id}`, { body: v }); f.body.value = ''; last = -1; await load(); } catch (x) { toast(x.message); }
    b.disabled = false; f.body.focus();
  };
  const oc = m.onclose; m.onclose = () => { clearInterval(chatTimer); oc?.(); };
}

function loginModal(why = '') {
  return new Promise((resolve) => {
    let phone = ls.get('tk:store:me', {}).phone || ''; let done = false;
    const m = modal('<div id="mk-lg"></div>'); m.onclose = () => resolve(done);
    const step1 = () => {
      m.querySelector('#mk-lg').innerHTML = `<h2>${T('Connexion', 'Sign in')}</h2><p style="color:var(--mut);margin:0 0 14px">${esc(why || T('Entrez votre numéro : nous vous envoyons un code par SMS. Pas de mot de passe.', 'Enter your number: we send you a code by SMS. No password.'))}</p>
        <form class="mk-form" id="mk-f1"><label>${T('Numéro de téléphone', 'Phone number')}<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="6 77 12 34 56" value="${esc(phone)}" required></label><p class="mk-err" hidden></p><button class="mk-btn full">${T('Recevoir le code', 'Get the code')}</button></form>`;
      const f = m.querySelector('#mk-f1'); f.phone.focus();
      f.onsubmit = async (e) => {
        e.preventDefault(); phone = e.target.phone.value; const er = m.querySelector('.mk-err'); er.hidden = true;
        try { step2(await call('POST', '/api/store/auth/start', { phone })); } catch (x) { er.textContent = x.message; er.hidden = false; }
      };
    };
    const step2 = (r) => {
      m.querySelector('#mk-lg').innerHTML = `<h2>${T('Code reçu par SMS', 'Code sent by SMS')}</h2><p style="color:var(--mut);margin:0 0 14px">${T('Envoyé au', 'Sent to')} <b>${esc(phone)}</b>. <a href="#" id="mk-chg" style="color:var(--pa)">${T('Changer', 'Change')}</a></p>
        ${r.demo_code ? `<p class="mk-note" style="margin:0 0 12px">${T('Démonstration : aucun SMS n\'est envoyé. Votre code est', 'Demo: no SMS is sent. Your code is')} <b style="letter-spacing:.1em">${r.demo_code}</b></p>` : ''}
        <form class="mk-form" id="mk-f2"><input name="code" class="mk-code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="••••••" required>
        ${r.known ? '' : `<label>${T('Votre nom', 'Your name')}<input name="name" autocomplete="name" placeholder="${T('Nom et prénom', 'Full name')}" value="${esc(ls.get('tk:store:me', {}).name || '')}"></label>`}
        <p class="mk-err" hidden></p><button class="mk-btn full">${T('Se connecter', 'Sign in')}</button></form>`;
      m.querySelector('#mk-chg').onclick = (e) => { e.preventDefault(); step1(); };
      const f = m.querySelector('#mk-f2'); f.code.focus();
      f.onsubmit = async (e) => {
        e.preventDefault(); const er = m.querySelector('.mk-err'); er.hidden = true;
        try {
          const res = await call('POST', '/api/store/auth/verify', { phone, code: f.code.value, name: f.name?.value });
          ls.set(TOKEN_KEY, res.token); ls.set('tk:store:me', { ...ls.get('tk:store:me', {}), phone, name: res.customer.name });
          await loadInfo(); done = true; toast(T(`Bienvenue ${res.customer.name.split(' ')[0]} !`, `Welcome ${res.customer.name.split(' ')[0]}!`)); m.close();
          if (!/panier|\/a\//.test(location.hash)) route(); else drawCounts();
        } catch (x) { er.textContent = x.message; er.hidden = false; }
      };
    };
    step1();
  });
}

// ---------- Favourites and account ----------
function favPage() {
  const list = info.items.filter((i) => favs().has(i.id));
  root.innerHTML = shell(`<div class="mk-sech"><h2>${T('Mes favoris', 'My favourites')}</h2></div>${!signedIn() ? `<div class="mk-empty">${ic('heart')}<p>${T('Connectez-vous pour voir vos favoris sur tous vos appareils.', 'Sign in to see your favourites on all your devices.')}</p><button class="mk-btn" id="mk-li">${T('Se connecter', 'Sign in')}</button></div>`
    : list.length ? `<div class="mk-grid">${list.map(card).join('')}</div>` : `<div class="mk-empty">${ic('heart')}<p>${T('Touchez le cœur sur un article pour le garder ici.', 'Tap the heart on an item to keep it here.')}</p><a class="mk-btn" href="#boutique/c/all">${T('Voir le catalogue', 'Browse the catalogue')}</a></div>`}`, { active: 'fav' });
  wireShell(); root.querySelector('#mk-li')?.addEventListener('click', () => loginModal().then((ok) => ok && route()));
}
const OST = { new: ['o', 'Reçue', 'Received'], confirmed: ['p', 'Confirmée', 'Confirmed'], shipped: ['p', 'En route', 'On the way'], delivered: ['ok', 'Livrée', 'Delivered'], cancelled: ['r', 'Annulée', 'Cancelled'] };
async function accountPage(tab) {
  if (!signedIn()) {
    root.innerHTML = shell(`<div class="mk-empty" style="max-width:460px;margin:0 auto">${ic('user')}<h2 style="color:var(--ink)">${T('Votre compte', 'Your account')}</h2><p>${T('Suivez vos commandes, gardez vos favoris, posez des questions et faites des offres. Connexion par SMS, sans mot de passe.', 'Track your orders, keep favourites, ask questions and make offers. SMS sign-in, no password.')}</p><button class="mk-btn" id="mk-li">${T('Se connecter avec mon numéro', 'Sign in with my number')}</button></div>`, { active: 'acc' });
    wireShell(); root.querySelector('#mk-li').onclick = () => loginModal().then((ok) => ok && route()); return;
  }
  root.innerHTML = shell('<div class="mk-empty">…</div>', { active: 'acc' }); wireShell();
  let d; try { d = await call('GET', '/api/store/me'); } catch { ls.del(TOKEN_KEY); await loadInfo(); return route(); }
  let chats = []; try { chats = await call('GET', '/api/store/chat'); } catch {}
  const tabs = [['commandes', 'box', T('Mes commandes', 'My orders'), d.orders.length], ['favoris', 'heart', T('Favoris', 'Favourites'), d.favorites.length], ['offres', 'tag', T('Mes offres', 'My offers'), d.offers.length], ['messages', 'chat', T('Messages', 'Messages'), chats.filter((c) => c.unread).length || chats.length], ['profil', 'user', T('Mon profil', 'My profile')]];
  const when = (iso) => new Date(iso).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' });
  const stl = { pending: T('En attente', 'Pending'), accepted: T('Acceptée : prix réservé', 'Accepted: price reserved'), refused: T('Refusée', 'Declined'), used: T('Utilisée', 'Used') };
  let body = '';
  if (tab === 'commandes') body = d.orders.map((o) => `<a class="mk-ord" href="#boutique/commande/${encodeURIComponent(o.token)}"><div style="flex:1;min-width:200px"><b>${esc(o.number)}</b> · <span style="color:var(--mut)">${when(o.created_at)}</span><div style="font-size:14px;margin-top:2px">${esc(tx(o.items || ''))}</div></div>
      <span class="mk-pill ${OST[o.status]?.[0]}">${T(OST[o.status]?.[1], OST[o.status]?.[2])}</span><b>${money(o.total)}</b>${ic('next')}</a>`).join('') || `<div class="mk-empty">${ic('box')}<p>${T('Pas encore de commande.', 'No orders yet.')}</p></div>`;
  else if (tab === 'favoris') body = d.favorites.length ? `<div class="mk-grid">${d.favorites.map(card).join('')}</div>` : `<div class="mk-empty">${ic('heart')}<p>${T('Aucun favori.', 'No favourites.')}</p></div>`;
  else if (tab === 'offres') body = d.offers.map((o) => `<a class="mk-ord" href="#boutique/a/${o.product_id}"><div style="flex:1;min-width:200px"><b>${esc(tx(o.name))}</b><div style="font-size:14px;color:var(--mut)">${when(o.created_at)}${o.reply ? ` · « ${esc(o.reply)} »` : ''}</div></div>
      <span class="mk-pill ${o.offer_status === 'refused' ? 'r' : o.offer_status === 'pending' ? 'o' : 'ok'}">${stl[o.offer_status]}</span><b>${money(o.offer_price)}</b></a>`).join('') || `<div class="mk-empty">${ic('tag')}<p>${T('Faites une offre de prix depuis la fiche d\'un article d\'occasion.', 'Make a price offer from a used item\'s page.')}</p></div>`;
  else if (tab === 'messages') body = chats.map((c) => `<a class="mk-ord" href="#boutique/a/${c.product_id}?chat=1"><img src="${esc(c.photo)}" alt="" style="width:52px;height:52px;border-radius:10px;object-fit:cover;background:var(--bg)"><div style="flex:1;min-width:180px"><b>${esc(tx(c.name))}</b><div style="font-size:14px;color:var(--mut)">${c.last.sender === 'shop' ? esc(info.shop.name) + ' : ' : ''}${c.last.kind === 'call' ? callTxt(c.last) : c.last.kind === 'whatsapp' ? 'WhatsApp' : esc(c.last.body.slice(0, 90))}</div></div>
      ${c.unread ? `<span class="mk-pill o">${c.unread} ${T('nouveau(x)', 'new')}</span>` : ''}${ic('next')}</a>`).join('') || `<div class="mk-empty">${ic('chat')}<p>${T('Écrivez à la boutique depuis la fiche d\'un article : bouton « Écrire ».', 'Message the shop from an item page: "Message" button.')}</p></div>`;
  else body = `<div class="mk-panel" style="max-width:520px"><form class="mk-form" id="mk-pf"><label>${T('Nom', 'Name')}<input name="name" value="${esc(d.customer.name)}"></label><label>${T('Téléphone', 'Phone')}<input value="${esc(d.customer.phone)}" readonly></label>
      <label>E-mail<input name="email" type="email" value="${esc(d.customer.email || '')}"></label>${d.customer.points ? `<p style="margin:0">${T('Points fidélité', 'Loyalty points')} : <b>${d.customer.points}</b></p>` : ''}<button class="mk-btn">${T('Enregistrer', 'Save')}</button></form>
      <button class="mk-btn ghost full" id="mk-lo" style="margin-top:12px">${ic('logout')}${T('Se déconnecter', 'Sign out')}</button></div>`;
  root.querySelector('.mk-main').innerHTML = `<div class="mk-sech"><h2>${T('Bonjour', 'Hello')} ${esc((d.customer.name || '').split(' ')[0])}</h2></div><div class="mk-acc"><nav class="mk-accnav">${tabs.map(([k, i, l, n]) => `<button type="button" data-at="${k}" class="${tab === k ? 'on' : ''}">${ic(i)}${l}${n ? ` <small style="margin-left:auto;color:var(--mut)">${n}</small>` : ''}</button>`).join('')}</nav><div>${body}</div></div>`;
  root.querySelectorAll('[data-at]').forEach((b) => (b.onclick = () => go(`#boutique/compte/${b.dataset.at}`)));
  wireCards(root);
  root.querySelector('#mk-pf')?.addEventListener('submit', async (e) => { e.preventDefault(); try { await call('PUT', '/api/store/me', { name: e.target.name.value, email: e.target.email.value }); await loadInfo(); toast(T('Profil enregistré', 'Profile saved')); } catch (x) { toast(x.message); } });
  root.querySelector('#mk-lo')?.addEventListener('click', async () => { try { await call('POST', '/api/store/auth/logout', {}); } catch {} ls.del(TOKEN_KEY); await loadInfo(); go('#boutique'); });
}

// ---------- Cart and checkout ----------
const AREAS = ['Akwa', 'Bonanjo', 'Bonapriso', 'Bali', 'Deïdo', 'Bonabéri', 'Bonamoussadi', 'Makepe', 'Kotto', 'Logpom', 'Logbessou', 'Ndokotti', 'Bépanda', 'Ndogbong', 'Cité des Palmiers', 'New Bell', 'Nyalla', 'Yassa', 'Japoma', 'PK 8', 'PK 10', 'PK 14', 'Village', 'Ndogpassi', 'Lendi', 'Beedi', 'Bonadibong', 'Akwa Nord'];
function deliveryDays() {
  const dl = new Date(Date.now() + 3600e3); const hour = dl.getUTCHours() + dl.getUTCMinutes() / 60; const out = [];
  for (let k = hour >= 18 ? 1 : 0; out.length < 8; k++) {
    const d = new Date(dl.getTime() + k * 864e5); const iso = d.toISOString().slice(0, 10);
    if (d.getUTCDay() === 0) continue;
    out.push({ iso, label: k === 0 ? T('Aujourd\'hui', 'Today') : k === 1 ? T('Demain', 'Tomorrow') : d.toLocaleDateString(loc(), { weekday: 'short', timeZone: 'UTC' }), sub: d.toLocaleDateString(loc(), { day: 'numeric', month: 'short', timeZone: 'UTC' }), today: k === 0 });
  }
  return out;
}
function timeOptions(day) {
  const dl = new Date(Date.now() + 3600e3); const earliest = day?.today ? dl.getUTCHours() + dl.getUTCMinutes() / 60 + 1.5 : 0; const out = [];
  for (let h = 8; h <= 19.5; h += 0.5) if (h >= earliest) out.push(`${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`);
  return out;
}
const fmtTime = (t) => (lang === 'en' ? t : t.replace(':', ' h '));
const fmtDay = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

function cartPage() {
  const s = info.shop; const ids = byId();
  let c = cart.get().filter((l) => ids[l.id] && ids[l.id].available > 0).map((l) => ({ ...l, qty: Math.min(l.qty, ids[l.id].available) }));
  cart.set(c);
  if (!c.length) { root.innerHTML = shell(`<div class="mk-empty">${ic('cart')}<h2 style="color:var(--ink)">${T('Votre panier est vide', 'Your cart is empty')}</h2><p>${T('Téléphones, ordinateurs, imprimantes, réseau, son et image : tout est dans le catalogue.', 'Phones, computers, printers, networking, audio and video: it\'s all in the catalogue.')}</p><a class="mk-btn" href="#boutique/c/all">${T('Voir le catalogue', 'Browse the catalogue')}</a></div>`, { active: 'cart' }); wireShell(); return; }
  const saved = { ...ls.get('tk:store:me', {}), ...(info.me ? { name: info.me.name, phone: info.me.phone } : {}) };
  const days = deliveryDays(); let day = days[0]; let geo = null; let promo = null;
  root.innerHTML = shell(`<div class="mk-sech"><h2>${T('Panier et commande', 'Cart and checkout')}</h2></div>
    <div class="mk-cart"><div><div id="mk-lines"></div>
      ${signedIn() ? '' : `<div class="mk-panel" style="display:flex;gap:12px;align-items:center;margin-bottom:12px;flex-wrap:wrap">${ic('user')}<span style="flex:1;min-width:200px"><b>${T('Connectez-vous pour commander', 'Sign in to order')}</b><br><small style="color:var(--mut)">${T('Vos commandes et vos offres acceptées sont liées à votre numéro.', 'Your orders and accepted offers are linked to your number.')}</small></span><button class="mk-btn sm" id="mk-li" type="button">${T('Se connecter', 'Sign in')}</button></div>`}
      <form class="mk-form mk-panel" id="mk-f" novalidate><h3 style="margin:0">${T('Vos coordonnées', 'Your details')}</h3>
        <label>${T('Nom et prénom', 'Full name')}<input name="name" required autocomplete="name" value="${esc(saved.name || '')}"></label>
        <label>${T('Téléphone', 'Phone')}<input name="phone" type="tel" required inputmode="tel" placeholder="6 77 12 34 56" value="${esc(saved.phone || '')}" ${signedIn() ? 'readonly' : ''}></label>
        <h3 style="margin:6px 0 0">${T('Livraison', 'Delivery')}</h3><div class="mk-opts">
          <label class="mk-opt"><input type="radio" name="delivery" value="city" checked><span><b>${T(`Livraison à ${s.city}`, `Delivery in ${s.city}`)}</b><small>${T('Tous les quartiers, même prix, au jour et à l\'heure choisis', 'Every area, same price, on the day and time you choose')}</small></span><em>${money(s.delivery_fee_city)}</em></label>
          <label class="mk-opt"><input type="radio" name="delivery" value="pickup"><span><b>${T('Retrait en boutique', 'Pick up in store')}</b><small>${esc(s.pickup_address || '')}</small></span><em>${T('Gratuit', 'Free')}</em></label></div>
        <div id="mk-addr" style="display:grid;gap:12px">
          <label>${T(`Quartier à ${s.city}`, `Area in ${s.city}`)}<input name="area" list="mk-areas" value="${esc(saved.area || '')}" placeholder="Bonamoussadi, Akwa, Makepe…"></label><small style="color:var(--mut);margin-top:-6px">${T(`Vous êtes hors de ${s.city} ? Choisissez le retrait en boutique.`, `Outside ${s.city}? Choose pickup in store.`)}</small>
          <datalist id="mk-areas">${AREAS.map((a) => `<option value="${esc(a)}">`).join('')}</datalist>
          <label>${T('Repère pour le livreur', 'Landmark for the driver')}<textarea name="landmark" rows="2" placeholder="${T('Ex. : face à la boulangerie, portail bleu, 2e étage', 'E.g. opposite the bakery, blue gate, 2nd floor')}">${esc(saved.landmark || '')}</textarea></label>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button type="button" class="mk-btn sm line" id="mk-geo">${ic('pin')}${T('Partager ma position', 'Share my location')}</button><small id="mk-geo-t" style="color:var(--mut)">${T('Le livreur vous trouve sans vous appeler dix fois.', 'The driver finds you without calling ten times.')}</small></div></div>
        <h3 style="margin:6px 0 0" id="mk-whenh">${T('Quand voulez-vous être livré ?', 'When do you want it delivered?')}</h3>
        <div class="mk-days">${days.map((d, i) => `<button type="button" data-d="${i}" class="${i ? '' : 'on'}"><b>${esc(d.label)}</b><small>${esc(d.sub)}</small></button>`).join('')}</div>
        <label>${T('Heure', 'Time')}<select name="wanted_time" id="mk-time"></select></label>
        <h3 style="margin:6px 0 0">${T('Paiement', 'Payment')}</h3><div class="mk-opts">
          ${s.momo.mtn_momo ? `<label class="mk-opt"><input type="radio" name="payment_method" value="mtn_momo" checked><span><b>MTN Mobile Money</b><small>${s.momo.manual ? T('Vous payez le numéro marchand de la boutique depuis votre téléphone', 'You pay the shop\'s merchant number from your phone') : T('Vous confirmez avec votre code secret', 'You confirm with your PIN')}</small></span></label>` : ''}
          ${s.momo.orange_money ? `<label class="mk-opt"><input type="radio" name="payment_method" value="orange_money" ${s.momo.mtn_momo ? '' : 'checked'}><span><b>Orange Money</b><small>${s.momo.manual ? T('Vous payez le numéro marchand de la boutique depuis votre téléphone', 'You pay the shop\'s merchant number from your phone') : T('Vous confirmez avec votre code secret', 'You confirm with your PIN')}</small></span></label>` : ''}
          ${s.cod ? `<label class="mk-opt"><input type="radio" name="payment_method" value="cod" ${s.momo.mtn_momo || s.momo.orange_money ? '' : 'checked'}><span><b>${T('Payer à la livraison ou au retrait', 'Pay on delivery or pickup')}</b><small>${T('En espèces ou Mobile Money, à la réception', 'Cash or Mobile Money, on receipt')}</small></span></label>` : ''}</div>
        <label>${T('Message pour la boutique (facultatif)', 'Message for the shop (optional)')}<textarea name="note" rows="2"></textarea></label>
        <p class="mk-err" id="mk-err" hidden></p></form></div>
      <aside class="mk-sum" id="mk-sum"></aside></div>`, { active: 'cart' });
  wireShell();
  root.querySelector('#mk-li')?.addEventListener('click', () => loginModal().then((ok) => ok && cartPage()));
  const f = root.querySelector('#mk-f');
  const drawTimes = () => { const sel = root.querySelector('#mk-time'); const cur = sel.value; const opts = timeOptions(day); sel.innerHTML = opts.map((t) => `<option value="${t}" ${t === cur ? 'selected' : ''}>${fmtTime(t)}</option>`).join(''); if (!opts.includes(cur)) sel.value = opts.includes('10:00') ? '10:00' : opts[0]; };
  root.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { day = days[Number(b.dataset.d)]; root.querySelectorAll('[data-d]').forEach((x) => x.classList.toggle('on', x === b)); drawTimes(); draw(); }));
  drawTimes();
  root.querySelector('#mk-geo').onclick = () => {
    const t = root.querySelector('#mk-geo-t');
    if (!navigator.geolocation) { t.textContent = T('Votre téléphone ne partage pas la position : décrivez le repère.', 'Your phone cannot share its location: describe a landmark.'); return; }
    t.textContent = T('Recherche de votre position…', 'Finding your location…');
    navigator.geolocation.getCurrentPosition((p) => { geo = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }; t.innerHTML = `<b style="color:var(--ok)">${T('Position enregistrée', 'Location saved')}</b> (± ${Math.round(p.coords.accuracy)} m)`; },
      () => { t.textContent = T('Position non disponible : décrivez bien le repère.', 'Location not available: describe the landmark.'); }, { enableHighAccuracy: true, timeout: 12000 });
  };
  const sub = () => c.reduce((t, l) => t + l.qty * ids[l.id].price, 0);
  const draw = () => {
    root.querySelector('#mk-lines').innerHTML = c.map((l) => { const it = ids[l.id]; return `<div class="mk-line"><img src="${esc(it.photo)}" alt=""><div class="t"><a href="#boutique/a/${it.id}"><b>${esc(tx(it.name))}</b></a><span class="mk-tag ${CONDITIONS[it.condition]?.tone || ''}">${esc(condTxt(it))}</span><div><b style="font-size:16px">${money(it.price)}</b>${it.was_price ? ` <s style="color:var(--mut);font-size:13px">${money(it.was_price)}</s>` : ''}${it.offer ? ` <span class="mk-tag g">${T('votre offre', 'your offer')}</span>` : ''}</div></div>
      <div class="mk-step" style="width:116px;flex:none"><button type="button" data-m="${l.id}">${ic(l.qty > 1 ? 'minus' : 'trash')}</button><b>${l.qty}</b><button type="button" data-p="${l.id}" ${l.qty >= it.available ? 'disabled' : ''}>${ic('plus')}</button></div></div>`; }).join('');
    const st = sub(); const d = f.delivery.value; const fee = d === 'pickup' ? 0 : s.delivery_fee_city; const disc = promo ? Math.min(st, promo.kind === 'percent' ? Math.round((st * promo.value) / 100) : promo.value) : 0;
    root.querySelector('#mk-addr').hidden = d === 'pickup';
    root.querySelector('#mk-whenh').textContent = d === 'pickup' ? T('Quand passez-vous en boutique ?', 'When will you come to the shop?') : T('Quand voulez-vous être livré ?', 'When do you want it delivered?');
    const pm = f.payment_method.value; const t = f.wanted_time.value; const save = c.reduce((a, l) => a + l.qty * Math.max(0, (ids[l.id].was_price || 0) - ids[l.id].price), 0);
    root.querySelector('#mk-sum').innerHTML = `<h3 style="margin:0 0 8px">${T('Récapitulatif', 'Summary')}</h3><div class="r2"><span>${T('Articles', 'Items')} (${c.reduce((n, l) => n + l.qty, 0)})</span><b>${money(st)}</b></div>
      ${save ? `<div class="r2" style="color:var(--ok)"><span>${T('Promotions déjà déduites', 'Deals already deducted')}</span><b>${money(save)}</b></div>` : ''}
      ${disc ? `<div class="r2" style="color:var(--ok)"><span>${T('Code', 'Code')} ${esc(promo.code)}</span><b>−${money(disc)}</b></div>` : ''}
      <div class="r2"><span>${T('Livraison', 'Delivery')}</span><b>${fee ? money(fee) : T('Gratuit', 'Free')}</b></div>
      <div class="r2"><span>${d === 'pickup' ? T('Retrait le', 'Pickup on') : T('Livré le', 'Delivered on')}</span><b style="text-align:right">${esc(day.label)} ${esc(day.sub)}${t ? `, ${fmtTime(t)}` : ''}</b></div>
      <div class="r2 tot"><span>Total</span><span>${money(st - disc + fee)}</span></div>
      <form id="mk-pc" style="display:grid;grid-template-columns:1fr auto;margin:10px 0 0;gap:8px"><input name="code" placeholder="${T('Code promo', 'Promo code')}" value="${esc(promo?.code || '')}" style="text-transform:uppercase;border:1px solid #d1d5db;border-radius:10px;padding:9px 12px;font:inherit"><button class="mk-btn sm line">${promo ? T('Retirer', 'Remove') : T('Appliquer', 'Apply')}</button></form>
      <p class="mk-err" id="mk-pcerr" hidden style="margin:6px 0 0;font-size:13px"></p>
      <button class="mk-btn o full" id="mk-go" style="margin-top:12px;height:52px;font-size:16px">${pm === 'cod' ? T('Valider ma commande', 'Place my order') : T('Commander et payer', 'Order and pay')} · ${money(st - disc + fee)}</button>
      <p style="font-size:13px;color:var(--mut);margin:10px 0 0">${pm === 'cod' ? T('Vous payez à la réception. La boutique vous appelle pour confirmer.', 'You pay on receipt. The shop calls you to confirm.') : (s.momo.manual ? T('Après validation, vous voyez le numéro marchand et le montant à payer depuis votre téléphone.', 'After you confirm, you see the merchant number and the amount to pay from your phone.') : T('Après validation, vous recevez la demande de paiement sur votre téléphone.', 'After you confirm, you get the payment request on your phone.'))} ${T('Les articles sont réservés pour vous dès la commande.', 'Items are reserved for you as soon as you order.')}</p>`;
    root.querySelector('#mk-go').onclick = submit;
    root.querySelector('#mk-pc').onsubmit = async (e) => {
      e.preventDefault(); const er = root.querySelector('#mk-pcerr'); er.hidden = true;
      if (promo) { promo = null; return draw(); }
      try { promo = await call('POST', '/api/store/promo-check', { code: e.target.code.value, subtotal: sub() }); toast(T('Code appliqué', 'Code applied')); draw(); } catch (x) { er.textContent = x.message; er.hidden = false; }
    };
    root.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { const l = c.find((x) => x.id === Number(b.dataset.m)); l.qty--; c = c.filter((x) => x.qty > 0); cart.set(c); if (!c.length) cartPage(); else draw(); }));
    root.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { const l = c.find((x) => x.id === Number(b.dataset.p)); if (l.qty < ids[l.id].available) l.qty++; cart.set(c); draw(); }));
  };
  f.addEventListener('change', (e) => { if (e.target.type === 'radio' || e.target.name === 'wanted_time') draw(); });
  const submit = async () => {
    const err = root.querySelector('#mk-err'); err.hidden = true;
    const v = Object.fromEntries(new FormData(f));
    const fail = (m) => { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    if (!v.name.trim()) return fail(T('Indiquez votre nom.', 'Enter your name.'));
    if (v.phone.replace(/\D/g, '').length < 9) return fail(T('Indiquez un numéro de téléphone valide, par exemple 6 77 12 34 56.', 'Enter a valid phone number, for example 6 77 12 34 56.'));
    if (v.delivery !== 'pickup' && !String(v.area || '').trim() && !String(v.landmark || '').trim()) return fail(T('Indiquez votre quartier et un repère pour la livraison.', 'Enter your area and a landmark for delivery.'));
    if (!signedIn()) { ls.set('tk:store:me', { ...ls.get('tk:store:me', {}), phone: v.phone, name: v.name }); if (!(await loginModal(T('Dernière étape : confirmez votre numéro avec le code reçu par SMS.', 'Last step: confirm your number with the SMS code.')))) return; }
    const btn = root.querySelector('#mk-go'); btn.disabled = true; btn.textContent = T('Envoi de la commande…', 'Sending your order…');
    try {
      const o = await call('POST', '/api/store/orders', { ...v, phone: info.me?.phone || v.phone, delivery: v.delivery === 'pickup' ? 'pickup' : 'city', city: s.city, promo_code: promo?.code || '', wanted_date: day.iso, ...(geo && v.delivery !== 'pickup' ? geo : {}), lines: c.map((l) => ({ product_id: l.id, qty: l.qty })) });
      ls.set('tk:store:me', { ...ls.get('tk:store:me', {}), name: v.name, phone: v.phone, area: v.area, landmark: v.landmark });
      cart.set([]); await loadInfo();
      go(`#boutique/commande/${o.token}`);
    } catch (e) { btn.disabled = false; fail(e.message); draw(); }
  };
  draw();
}

// ---------- Order tracking and Mobile Money payment ----------
async function orderPage(token) {
  const STEPS = [['new', T('Reçue', 'Received')], ['confirmed', T('Confirmée', 'Confirmed')], ['shipped', T('En route', 'On the way')], ['delivered', T('Livrée', 'Delivered')]];
  let o;
  try { o = await call('GET', `/api/store/orders/${encodeURIComponent(token)}`); } catch (e) { root.innerHTML = shell(`<div class="mk-empty"><b>${esc(e.message)}</b></div>`); wireShell(); return; }
  const idx = STEPS.findIndex(([k]) => k === o.status); const momo = o.payment_method !== 'cod';
  const provider = o.payment_method === 'orange_money' ? 'Orange Money' : 'MTN MoMo';
  const manualNo = momo && o.manual?.[o.payment_method];
  const ussd = o.payment_method === 'orange_money' ? '#150#' : '*126#';
  const manualBox = () => `<div class="mk-panel" style="margin-bottom:12px"><h3 style="margin:0 0 8px">${T('Payer avec', 'Pay with')} ${provider}</h3>
    ${o.payment_status === 'pending' ? `<div style="background:#fff7e6;border-radius:12px;padding:12px 14px;color:#7c4a03;line-height:1.5"><b style="font-size:16px">${ic('clock')} ${T('Paiement envoyé, en vérification', 'Payment sent, being checked')}</b><br>${T(`Transaction ${esc(o.momo_tx)}. La boutique vérifie son compte ${provider} et confirme votre commande, en général en quelques minutes pendant les heures d'ouverture.`, `Transaction ${esc(o.momo_tx)}. The shop checks its ${provider} account and confirms your order, usually within minutes during opening hours.`)}</div>`
      : `${o.payment_status === 'failed' ? `<p class="mk-err">${T('La boutique n\'a pas trouvé ce paiement. Vérifiez l\'ID de la transaction ou écrivez-nous sur WhatsApp.', 'The shop could not find this payment. Check the transaction ID or message us on WhatsApp.')}</p>` : ''}
      <ol class="mk-paysteps">
        <li>${T(`Composez <b>${ussd}</b> ou ouvrez l'application ${provider}, puis choisissez le paiement marchand (ou le transfert).`, `Dial <b>${ussd}</b> or open the ${provider} app, then choose merchant payment (or transfer).`)}</li>
        <li>${T('Numéro marchand', 'Merchant number')} : <b class="mk-copy" data-copy="${esc(manualNo.replace(/\s/g, ''))}">${esc(manualNo)} ${ic('copy')}</b>${o.manual.name ? `<br><small>${T('Le nom affiché doit être', 'The name shown must be')} <b>${esc(o.manual.name)}</b></small>` : ''}</li>
        <li>${T('Montant', 'Amount')} : <b class="mk-copy" data-copy="${o.total}">${money(o.total)} ${ic('copy')}</b></li>
        <li>${T('Confirmez avec votre code secret. Vous recevez un SMS avec l\'ID de la transaction : écrivez-le ci-dessous.', 'Confirm with your PIN. You get an SMS with the transaction ID: type it below.')}</li></ol>
      <form class="mk-form" id="mk-df"><label>${T('ID de la transaction (dans le SMS)', 'Transaction ID (in the SMS)')}<input name="tx" required minlength="5" autocomplete="off" placeholder="${o.payment_method === 'orange_money' ? 'MP261225.1234.A12345' : '1234567890'}"></label>
        <label>${T('Numéro qui a payé', 'Number that paid')}<input name="phone" type="tel" inputmode="tel" value="${esc(o.phone.replace(/^237/, ''))}"></label>
        <button class="mk-btn o full">${T('J\'ai payé', 'I have paid')} · ${money(o.total)}</button></form>`}</div>`;
  const payBox = !momo ? `<div class="mk-panel" style="margin-bottom:12px"><h3 style="margin:0 0 6px">${o.delivery === 'pickup' ? T('Paiement à la boutique', 'Pay at the shop') : T('Paiement à la livraison', 'Pay on delivery')}</h3><p style="margin:0">${T('Vous payez', 'You pay')} <b>${money(o.total)}</b> ${T('en espèces ou Mobile Money', 'in cash or Mobile Money')} ${o.delivery === 'pickup' ? T('au retrait', 'at pickup') : T('au livreur', 'to the driver')}.</p></div>`
    : o.payment_status === 'paid' ? `<div class="mk-okbox" style="margin-bottom:12px"><b>${T('Paiement reçu', 'Payment received')} · ${money(o.total)}</b><br>${provider}${o.momo_tx ? ` · transaction ${esc(o.momo_tx)}` : ''}</div>`
      : manualNo ? manualBox()
      : `<div class="mk-panel" style="margin-bottom:12px"><h3 style="margin:0 0 8px">${T('Payer avec', 'Pay with')} ${provider}</h3>
        ${o.payment_status === 'pending' ? `<p style="margin:0 0 10px">${T(`<b>Regardez votre téléphone</b> : confirmez le paiement de ${money(o.total)} avec votre code secret ${provider}.`, `<b>Check your phone</b>: confirm the payment of ${money(o.total)} with your ${provider} PIN.`)}</p><p class="mk-cond w">${T('En attente de votre confirmation…', 'Waiting for your confirmation…')}</p>`
          : `${o.payment_status === 'failed' ? `<p class="mk-err">${T('Le paiement n\'a pas abouti. Vous pouvez réessayer.', 'The payment did not go through. You can try again.')}</p>` : ''}<form class="mk-form" id="mk-pf"><label>${T('Numéro', 'Number')} ${provider}<input name="phone" type="tel" inputmode="tel" value="${esc(o.phone.replace(/^237/, ''))}"></label><button class="mk-btn o full">${T('Recevoir la demande de paiement', 'Get the payment request')} · ${money(o.total)}</button></form>`}
        ${info.shop.momo.demo ? `<p class="mk-note" style="margin:10px 0 0">${T('Démonstration : aucun argent n\'est prélevé, le paiement est confirmé automatiquement après 5 secondes.', 'Demo: no money is taken, the payment is confirmed automatically after 5 seconds.')}</p>` : ''}</div>`;
  const when = o.wanted_date ? `${fmtDay(o.wanted_date)}${o.wanted_time ? `, ${fmtTime(o.wanted_time)}` : ''}` : '';
  const hours = (lang === 'en' && o.shop.hours_en) || o.shop.hours;
  const place = o.delivery === 'pickup' ? esc(o.shop.pickup_address || '') + (hours ? `<br>${esc(hours)}` : '')
    : `${esc([o.area, o.city].filter(Boolean).join(', ') || o.address)}${o.landmark ? `<br>${esc(o.landmark)}` : ''}${o.lat != null ? `<br><small style="color:var(--ok);font-weight:700">${T('Position GPS partagée avec le livreur', 'GPS location shared with the driver')}</small>` : ''}`;
  root.innerHTML = shell(`<div style="max-width:780px;margin:0 auto">
    <div class="mk-panel" style="background:linear-gradient(135deg,#fff4c2,#fff)"><b style="font-size:22px">${o.status === 'cancelled' ? T('Commande annulée', 'Order cancelled') : T('Merci, votre commande est enregistrée !', 'Thank you, your order is placed!')}</b><br>${T('Commande', 'Order')} <b>${esc(o.number)}</b> · ${esc(o.name)} · ${new Date(o.created_at).toLocaleString(loc(), { dateStyle: 'medium', timeStyle: 'short' })}</div>
    ${o.status !== 'cancelled' ? `<div class="mk-steps">${STEPS.map(([k, l], i) => `<div class="${i <= idx ? 'on' : ''}"><i></i>${o.delivery === 'pickup' && k === 'shipped' ? T('Prête', 'Ready') : l}</div>`).join('')}</div>${payBox}` : ''}
    <div class="mk-panel" style="margin-bottom:12px"><h3 style="margin:0 0 6px">${o.delivery === 'pickup' ? T('Retrait en boutique', 'Pickup in store') : T('Livraison', 'Delivery')}</h3>${when ? `<p style="margin:0 0 6px"><b>${esc(when.charAt(0).toUpperCase() + when.slice(1))}</b></p>` : ''}<p style="margin:0">${place}</p></div>
    <div class="mk-panel"><h3 style="margin:0 0 6px">${T('Vos articles', 'Your items')}</h3>${o.lines.map((l) => `<div class="mk-line" style="padding:6px 0;margin:0"><img src="${esc(l.photo)}" alt=""><div class="t"><b>${esc(tx(l.description))}</b><span>${l.qty} × ${money(l.unit_price)}${l.list_price && l.unit_price < l.list_price ? ` <s style="color:var(--mut)">${money(l.list_price)}</s>` : ''}</span></div><b>${money(l.total)}</b></div>`).join('')}
      <div class="mk-sum" style="position:static;padding:8px 0 0">${o.discount ? `<div class="r2" style="color:var(--ok)"><span>${T('Code', 'Code')} ${esc(o.promo_code)}</span><b>−${money(o.discount)}</b></div>` : ''}<div class="r2"><span>${T('Livraison', 'Delivery')}</span><b>${o.delivery_fee ? money(o.delivery_fee) : T('Gratuit', 'Free')}</b></div><div class="r2 tot"><span>Total</span><span>${money(o.total)}</span></div></div></div>
    ${o.shop.whatsapp ? `<a class="mk-btn wa full" style="margin-top:14px" target="_blank" rel="noopener" href="${waLink(T(`Bonjour, au sujet de ma commande ${o.number} (${o.name}).`, `Hello, about my order ${o.number} (${o.name}).`))}">${ic('wa')} ${T('Une question ? Écrivez-nous sur WhatsApp', 'A question? Message us on WhatsApp')}</a>` : ''}
    <p style="text-align:center;margin-top:18px"><a class="mk-btn line" href="#boutique">${T('Continuer mes achats', 'Continue shopping')}</a></p></div>`);
  wireShell(); window.scrollTo(0, 0);
  root.querySelectorAll('.mk-copy').forEach((b) => (b.onclick = () => { navigator.clipboard?.writeText(b.dataset.copy).then(() => toast(T('Copié', 'Copied'))).catch(() => {}); }));
  root.querySelector('#mk-df')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true;
    try { await call('POST', `/api/store/orders/${encodeURIComponent(token)}/declare`, { provider: o.payment_method, tx: e.target.tx.value, phone: e.target.phone.value }); orderPage(token); }
    catch (err) { b.disabled = false; toast(err.message); }
  });
  root.querySelector('#mk-pf')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; b.textContent = T('Envoi de la demande…', 'Sending the request…');
    try { await call('POST', `/api/store/orders/${encodeURIComponent(token)}/pay`, { provider: o.payment_method, phone: e.target.phone.value }); orderPage(token); }
    catch (err) { b.disabled = false; b.textContent = T('Réessayer', 'Try again'); toast(err.message); }
  });
  if (o.payment_status === 'pending' && !manualNo) poll = setInterval(async () => { try { const x = await call('GET', `/api/store/orders/${encodeURIComponent(token)}/pay`); if (!here()) return unmount(); if (x.payment_status !== 'pending') { clearInterval(poll); orderPage(token); } } catch {} }, 2000);
  else if (!['delivered', 'cancelled'].includes(o.status)) poll = setInterval(async () => { try { const x = await call('GET', `/api/store/orders/${encodeURIComponent(token)}`); if (!here()) return unmount(); if (x.status !== o.status || x.payment_status !== o.payment_status) orderPage(token); } catch {} }, 15000);
}
