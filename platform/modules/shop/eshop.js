// Teknons POS online store: the shop's catalogue on the web (photos, condition,
// origin, warranty, specs), a cart and checkout with MTN MoMo, Orange Money or
// payment on delivery, and the orders desk in the back office.
// The store and the till share one stock: an article in an open online order is
// reserved, and becomes a sale of the "Boutique en ligne" register when delivered.
import crypto from 'node:crypto';
import { requirePerm } from '../../core/auth.js';
import { bad, notFound, conflict } from '../../core/errors.js';
import { str, int, oneOf } from '../../core/validate.js';
import { now } from '../../core/schema.js';
import { raiseAlert, audit } from '../../core/alerts.js';
import { fcfa } from '../../core/format.js';
import { normalizePhone, PROVIDERS } from '../../core/payments/mobile-money.js';
import { nextNumber } from '../accounting/ledger.js';
import * as S from './sales.js';
import { chatRoutes } from './eshop-chat.js';
import { marketRoutes, applyOnlinePrices, ratingsMap, storeCustomer, codeDiscount } from './eshop-market.js';

import { CONDITIONS as COND_TERMS, GRADES, DEFECTS, conditionLine } from '../../public/js/eshop-terms.js';
export const CONDITIONS = Object.fromEntries(Object.entries(COND_TERMS).map(([k, v]) => [k, v.fr]));
export const ORDER_STATUS = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const OPEN = "('new','confirmed','shipped')";
const WEB_USER_EMAIL = (cid) => `boutique-en-ligne+${cid}@teknons.local`;

export function migrateEshop(db) {
  db.migrate('shop-web-001', `
    CREATE TABLE shop_web_settings (
      company_id INTEGER PRIMARY KEY REFERENCES companies(id),
      enabled INTEGER NOT NULL DEFAULT 1,
      store_id INTEGER,                         -- stock location the online store sells from
      tagline TEXT DEFAULT '',
      about TEXT DEFAULT '',
      whatsapp TEXT DEFAULT '',
      pickup_address TEXT DEFAULT '',
      city TEXT DEFAULT 'Douala',
      delivery_fee_city INTEGER NOT NULL DEFAULT 1500,
      delivery_fee_other INTEGER NOT NULL DEFAULT 5000,
      cod INTEGER NOT NULL DEFAULT 1,           -- payment on delivery allowed
      hours TEXT DEFAULT ''
    );
    CREATE TABLE shop_web_items (
      product_id INTEGER PRIMARY KEY REFERENCES products(id),
      company_id INTEGER NOT NULL,
      published INTEGER NOT NULL DEFAULT 0,
      featured INTEGER NOT NULL DEFAULT 0,
      brand TEXT DEFAULT '',
      condition TEXT NOT NULL DEFAULT 'tres_bon',
      origin TEXT DEFAULT '',
      warranty_months INTEGER NOT NULL DEFAULT 0,
      new_price INTEGER NOT NULL DEFAULT 0,     -- price of the same article new, shown crossed out
      description TEXT DEFAULT '',
      specs TEXT NOT NULL DEFAULT '[]',         -- [[label, value], ...]
      photos TEXT NOT NULL DEFAULT '[]'         -- data URLs or file URLs
    );
    CREATE TABLE shop_web_orders (
      id INTEGER PRIMARY KEY,
      company_id INTEGER NOT NULL,
      number TEXT NOT NULL,
      token TEXT NOT NULL UNIQUE,
      customer_id INTEGER REFERENCES partners(id),
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      delivery TEXT NOT NULL CHECK (delivery IN ('pickup','city','other')),
      city TEXT DEFAULT '',
      address TEXT DEFAULT '',
      delivery_fee INTEGER NOT NULL DEFAULT 0,
      subtotal INTEGER NOT NULL,
      total INTEGER NOT NULL,
      payment_method TEXT NOT NULL CHECK (payment_method IN ('mtn_momo','orange_money','cod')),
      payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','pending','paid','failed')),
      momo_phone TEXT DEFAULT '',
      momo_ref TEXT DEFAULT '',
      momo_tx TEXT DEFAULT '',
      momo_at TEXT,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','confirmed','shipped','delivered','cancelled')),
      sale_id INTEGER,
      note TEXT DEFAULT '',
      staff_note TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX shop_web_orders_c ON shop_web_orders(company_id, status, created_at);
    CREATE TABLE shop_web_order_lines (
      id INTEGER PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES shop_web_orders(id),
      product_id INTEGER NOT NULL,
      description TEXT NOT NULL,
      qty REAL NOT NULL,
      unit_price INTEGER NOT NULL,
      total INTEGER NOT NULL
    );
  `);
}

export function migrateEshop2(db) {
  db.migrate('shop-web-002', `
    ALTER TABLE shop_web_items ADD COLUMN grade TEXT NOT NULL DEFAULT '';
    ALTER TABLE shop_web_items ADD COLUMN defects TEXT NOT NULL DEFAULT '[]';      -- keys of DEFECTS
    ALTER TABLE shop_web_items ADD COLUMN defects_note TEXT NOT NULL DEFAULT '';   -- anything else that does not work
    ALTER TABLE shop_web_items ADD COLUMN description_en TEXT NOT NULL DEFAULT '';
    UPDATE shop_web_items SET grade = condition, condition = 'occasion' WHERE condition IN ('comme_neuf','tres_bon','bon','correct');
    ALTER TABLE shop_web_orders ADD COLUMN area TEXT NOT NULL DEFAULT '';          -- neighbourhood
    ALTER TABLE shop_web_orders ADD COLUMN landmark TEXT NOT NULL DEFAULT '';
    ALTER TABLE shop_web_orders ADD COLUMN lat REAL;
    ALTER TABLE shop_web_orders ADD COLUMN lng REAL;
    ALTER TABLE shop_web_orders ADD COLUMN wanted_date TEXT NOT NULL DEFAULT '';   -- day the customer wants it
    ALTER TABLE shop_web_orders ADD COLUMN wanted_time TEXT NOT NULL DEFAULT '';   -- HH:MM
    ALTER TABLE shop_web_orders ADD COLUMN lang TEXT NOT NULL DEFAULT 'fr';
    ALTER TABLE shop_web_settings ADD COLUMN tagline_en TEXT NOT NULL DEFAULT '';
    ALTER TABLE shop_web_settings ADD COLUMN about_en TEXT NOT NULL DEFAULT '';
    ALTER TABLE shop_web_settings ADD COLUMN hours_en TEXT NOT NULL DEFAULT '';
  `);
}

/** Payment straight to the shop's own MTN / Orange merchant account: the customer
 * pays from his phone, types the transaction ID, and the shop confirms it. */
export function migrateEshop3(db) {
  db.migrate('shop-web-004', `
    ALTER TABLE shop_web_settings ADD COLUMN pay_mode TEXT NOT NULL DEFAULT 'manual';  -- manual (merchant numbers) or api
    ALTER TABLE shop_web_settings ADD COLUMN mtn_merchant TEXT NOT NULL DEFAULT '';
    ALTER TABLE shop_web_settings ADD COLUMN om_merchant TEXT NOT NULL DEFAULT '';
    ALTER TABLE shop_web_settings ADD COLUMN merchant_name TEXT NOT NULL DEFAULT '';
    ALTER TABLE shop_web_orders ADD COLUMN pay_declared_at TEXT;
    ALTER TABLE shop_web_items ADD COLUMN defect_photos TEXT NOT NULL DEFAULT '[]';  -- [{src, note}]: close-ups of each defect
  `);
}
const MERCHANT = { mtn_momo: 'mtn_merchant', orange_money: 'om_merchant' };
/** How each Mobile Money option works for this shop: 'manual', 'api' or false. */
const payWay = (st, momo, provider) => (st.pay_mode === 'api' ? (momo.configured(provider) ? 'api' : false) : (st[MERCHANT[provider]] ? 'manual' : false));
const manualInfo = (st) => (st.pay_mode === 'api' ? null : { name: st.merchant_name, mtn_momo: st.mtn_merchant, orange_money: st.om_merchant });

const parse = (s, def) => { try { return JSON.parse(s); } catch { return def; } };

export function webSettings(db, cid) {
  db.run('INSERT OR IGNORE INTO shop_web_settings (company_id) VALUES (?)', cid);
  const s = db.get('SELECT * FROM shop_web_settings WHERE company_id = ?', cid);
  if (!s.store_id) s.store_id = db.get("SELECT id FROM shop_stores WHERE company_id = ? AND active = 1 ORDER BY kind = 'warehouse', id LIMIT 1", cid)?.id || null;
  return s;
}

/** Quantity reserved by online orders not yet delivered. */
export function reservedQty(db, cid, productId) {
  return db.get(`SELECT COALESCE(SUM(l.qty), 0) q FROM shop_web_order_lines l JOIN shop_web_orders o ON o.id = l.order_id
    WHERE o.company_id = ? AND o.status IN ${OPEN} AND o.sale_id IS NULL AND l.product_id = ?`, cid, productId).q;
}
export function reservedMap(db, cid) {
  const out = {};
  for (const r of db.all(`SELECT l.product_id, SUM(l.qty) q FROM shop_web_order_lines l JOIN shop_web_orders o ON o.id = l.order_id
    WHERE o.company_id = ? AND o.status IN ${OPEN} AND o.sale_id IS NULL GROUP BY l.product_id`, cid)) out[r.product_id] = r.q;
  return out;
}

function itemRows(db, cid, storeId, { publishedOnly, id } = {}) {
  const res = reservedMap(db, cid);
  const rows = db.all(`SELECT p.id, p.name, p.created_at, p.description pdesc, i.retail_price price, i.category_id, c.name category, i.barcode,
      COALESCE(w.published, 0) published, COALESCE(w.featured, 0) featured, COALESCE(w.brand, '') brand, COALESCE(w.condition, 'occasion') condition, COALESCE(w.grade, '') grade, COALESCE(w.defects, '[]') defects, COALESCE(w.defects_note, '') defects_note, COALESCE(w.description_en, '') description_en,
      COALESCE(w.origin, '') origin, COALESCE(w.warranty_months, 0) warranty_months, COALESCE(w.new_price, 0) new_price,
      COALESCE(w.description, '') description, COALESCE(w.specs, '[]') specs, COALESCE(w.photos, '[]') photos, COALESCE(w.defect_photos, '[]') defect_photos,
      COALESCE((SELECT qty FROM shop_stock WHERE store_id = ? AND product_id = p.id), 0) stock
    FROM shop_items i JOIN products p ON p.id = i.product_id LEFT JOIN shop_web_items w ON w.product_id = p.id LEFT JOIN shop_categories c ON c.id = i.category_id
    WHERE i.company_id = ? AND p.active = 1 ${publishedOnly ? 'AND w.published = 1' : ''} ${id ? 'AND p.id = ?' : ''} ORDER BY COALESCE(w.featured, 0) DESC, p.name`,
  ...[storeId || 0, cid, ...(id ? [id] : [])]);
  return rows.map((r) => ({ ...r, specs: parse(r.specs, []), photos: parse(r.photos, []), defect_photos: parse(r.defect_photos, []), defects: parse(r.defects, []), reserved: res[r.id] || 0, available: Math.max(0, Math.floor(r.stock - (res[r.id] || 0))), condition_label: CONDITIONS[r.condition] || r.condition }));
}

function publicItem(r, full) {
  const o = { id: r.id, name: r.name, price: r.price, new_price: r.new_price, category_id: r.category_id, category: r.category, brand: r.brand, condition: r.condition, condition_label: r.condition_label, grade: r.grade, defects: r.defects, defects_note: r.defects_note,
    origin: r.origin, warranty_months: r.warranty_months, available: r.available, featured: r.featured, photo: r.photos[0] || '', photo2: r.photos[1] || '',
    list_price: r.list_price ?? r.price, was_price: r.was_price || 0, promo_label: r.promo_label || '', promo_ends: r.promo_ends || null, deal: !!r.deal, offer: !!r.offer_id,
    rating: r.rating || 0, reviews: r.reviews || 0, comments: r.comments || 0, created_at: r.created_at };
  o.n_defect_photos = r.defect_photos.length;
  if (full) Object.assign(o, { defect_photos: r.defect_photos, photos: r.photos, specs: r.specs, description: r.description || r.pdesc, description_en: r.description_en });
  return o;
}

function orderOf(db, cid, id) {
  const o = db.get('SELECT * FROM shop_web_orders WHERE id = ? AND company_id = ?', id, cid);
  if (!o) throw notFound('Commande introuvable');
  o.lines = db.all('SELECT l.*, (SELECT photos FROM shop_web_items WHERE product_id = l.product_id) photos FROM shop_web_order_lines l WHERE order_id = ?', o.id)
    .map((l) => ({ ...l, photo: parse(l.photos, [])[0] || '', photos: undefined }));
  if (o.sale_id) o.sale_number = db.get('SELECT number FROM shop_sales WHERE id = ?', o.sale_id)?.number;
  return o;
}
const publicOrder = (o, company, st) => ({
  number: o.number, token: o.token, name: o.name, phone: o.phone, delivery: o.delivery, city: o.city, address: o.address, area: o.area, landmark: o.landmark, lat: o.lat, lng: o.lng, wanted_date: o.wanted_date, wanted_time: o.wanted_time, delivery_fee: o.delivery_fee, subtotal: o.subtotal, discount: o.discount, promo_code: o.promo_code, total: o.total,
  payment_method: o.payment_method, payment_status: o.payment_status, momo_tx: o.momo_tx, momo_phone: o.momo_phone, pay_declared_at: o.pay_declared_at, status: o.status, created_at: o.created_at, updated_at: o.updated_at,
  lines: o.lines.map((l) => ({ description: l.description, qty: l.qty, unit_price: l.unit_price, list_price: l.list_price, price_note: l.price_note, total: l.total, photo: l.photo, product_id: l.product_id })),
  manual: manualInfo(st),
  shop: { name: company.name, phone: company.phone, whatsapp: st.whatsapp, pickup_address: st.pickup_address, hours: st.hours, hours_en: st.hours_en },
});

/** The hidden till user and register that online sales are recorded under. */
function webSession(db, bus, cid, storeId) {
  let u = db.get('SELECT * FROM users WHERE email = ?', WEB_USER_EMAIL(cid));
  if (!u) {
    db.run("INSERT INTO users (company_id, name, email, password_hash, role, active, created_at) VALUES (?, 'Boutique en ligne', ?, '!', 'cashier', 0, ?)", cid, WEB_USER_EMAIL(cid), now());
    u = db.get('SELECT * FROM users WHERE email = ?', WEB_USER_EMAIL(cid));
  }
  let reg = db.get("SELECT * FROM shop_registers WHERE company_id = ? AND store_id = ? AND name = 'Boutique en ligne'", cid, storeId);
  if (!reg) {
    db.run("INSERT INTO shop_registers (company_id, store_id, name) VALUES (?, ?, 'Boutique en ligne')", cid, storeId);
    reg = db.get("SELECT * FROM shop_registers WHERE company_id = ? AND store_id = ? AND name = 'Boutique en ligne'", cid, storeId);
  }
  let s = db.get("SELECT * FROM shop_sessions WHERE register_id = ? AND status = 'open'", reg.id);
  if (!s) S.openSession(db, bus, { user: u, req: { headers: {} } }, { register_id: reg.id, opening_float: 0 });
  return { user: u, session: db.get("SELECT * FROM shop_sessions WHERE register_id = ? AND status = 'open'", reg.id) };
}

function customerFor(db, cid, name, phone, email, address, city) {
  const p = db.get("SELECT p.id FROM partners p JOIN shop_customers sc ON sc.partner_id = p.id WHERE p.company_id = ? AND p.kind = 'client' AND substr(REPLACE(REPLACE(REPLACE(p.phone, ' ', ''), '+', ''), '-', ''), -9) = substr(?, -9) ORDER BY p.id LIMIT 1", cid, phone);
  if (p) return p.id;
  const r = db.run("INSERT INTO partners (company_id, kind, name, phone, email, address, city, created_at) VALUES (?, 'client', ?,?,?,?,?,?)", cid, name, phone, email, address, city || 'Douala', now());
  const pid = Number(r.lastInsertRowid);
  db.run("INSERT INTO shop_customers (partner_id, company_id, card_no, price_level) VALUES (?,?,?, 'retail')", pid, cid, `W${String(pid).padStart(7, '0')}`);
  return pid;
}

function marketRows(db, cid, st, rows, partnerId) {
  applyOnlinePrices(db, cid, rows, st, partnerId);
  const rt = ratingsMap(db, cid);
  for (const r of rows) Object.assign(r, rt[r.id] || {});
  return rows;
}

export function eshopRoutes(r, { db, bus, momo }) {
  const cid = (ctx) => ctx.user.company_id;
  const changed = (c, id) => bus.emit(c, 'change', { entity: 'web_order', id });
  const company = (c) => db.get('SELECT * FROM companies WHERE id = ?', c);
  // The public store serves one company: ?shop=<id>, or the first one on the server.
  const shopId = (ctx) => {
    const id = Number(ctx.query.shop) || db.get('SELECT company_id FROM shop_web_settings WHERE enabled = 1 ORDER BY company_id LIMIT 1')?.company_id || db.get('SELECT id FROM companies ORDER BY id LIMIT 1')?.id;
    if (!id) throw notFound('Boutique introuvable');
    const st = webSettings(db, id);
    if (!st.enabled) throw notFound('La boutique en ligne est fermée pour le moment');
    return { c: id, st };
  };

  marketRoutes(r, { db, bus, momo, shopId, itemRows, publicItem, customerFor, webSettings });
  chatRoutes(r, { db, bus, shopId });

  // ---------------- Public store (no sign-in) ----------------
  r.get('/api/store/info', (ctx) => {
    const { c, st } = shopId(ctx); const co = company(c);
    const u = storeCustomer(db, ctx, c);
    const items = marketRows(db, c, st, itemRows(db, c, st.store_id, { publishedOnly: true }), u?.id);
    const cats = {}; const brands = {};
    for (const i of items) { if (i.category_id) cats[i.category_id] = { id: i.category_id, name: i.category, n: (cats[i.category_id]?.n || 0) + 1 }; if (i.brand) brands[i.brand] = (brands[i.brand] || 0) + 1; }
    return {
      shop: { id: c, name: co.name, logo: co.logo || '', phone: co.phone, city: st.city, address: co.address, tagline: st.tagline, about: st.about, tagline_en: st.tagline_en, about_en: st.about_en, hours_en: st.hours_en, whatsapp: st.whatsapp, pickup_address: st.pickup_address, hours: st.hours,
        delivery_fee_city: st.delivery_fee_city, delivery_fee_other: st.delivery_fee_other, cod: !!st.cod, momo: { mtn_momo: !!payWay(st, momo, 'mtn_momo'), orange_money: !!payWay(st, momo, 'orange_money'), demo: momo.mode === 'simulation' && st.pay_mode === 'api', manual: manualInfo(st) } },
      categories: Object.values(cats), brands: Object.entries(brands).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n), conditions: CONDITIONS, condition_counts: items.reduce((m, i) => ((m[i.condition] = (m[i.condition] || 0) + 1), m), {}),
      items: items.map((i) => publicItem(i)),
      deal: st.deal_product_id && st.deal_ends_at > now() ? { product_id: st.deal_product_id, ends_at: st.deal_ends_at } : null,
      me: u ? { name: u.name, phone: u.phone, favorites: db.all('SELECT product_id FROM shop_web_favorites WHERE partner_id = ?', u.id).map((x) => x.product_id) } : null,
      codes_active: !!db.get('SELECT id FROM shop_web_codes WHERE company_id = ? AND active = 1 LIMIT 1', c),
    };
  });
  r.get('/api/store/items/:id', (ctx) => {
    const { c, st } = shopId(ctx);
    const [it] = marketRows(db, c, st, itemRows(db, c, st.store_id, { publishedOnly: true, id: Number(ctx.params.id) }), storeCustomer(db, ctx, c)?.id);
    if (!it) throw notFound('Article introuvable ou déjà vendu');
    return publicItem(it, true);
  });
  r.post('/api/store/orders', (ctx) => {
    const { c, st } = shopId(ctx); const b = ctx.body; const co = company(c);
    const name = str(b.name, 120); if (!name) throw bad('name', b.lang === 'en' ? 'Enter your name' : 'Indiquez votre nom');
    let phone; try { phone = normalizePhone(b.phone); } catch { throw bad('phone', 'Numéro de téléphone invalide'); }
    const en = b.lang === 'en'; const M = (fr, e) => (en ? e : fr);
    const delivery = oneOf(b.delivery, ['pickup', 'city', 'other'], 'delivery');
    if (delivery === 'other') throw bad('delivery', M(`Nous livrons uniquement à ${st.city}. Choisissez le retrait en boutique.`, `We only deliver in ${st.city}. Choose pickup in store.`));
    const area = str(b.area, 80); const landmark = str(b.landmark, 300);
    if (delivery !== 'pickup' && !area && !str(b.address, 300) && !landmark) throw bad('area', M('Indiquez votre quartier ou un repère pour la livraison', 'Tell us your area or a landmark for delivery'));
    const lat = Number(b.lat); const lng = Number(b.lng); const hasPos = Number.isFinite(lat) && Number.isFinite(lng) && b.lat !== '' && b.lat != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    const wantedDate = /^\d{4}-\d{2}-\d{2}$/.test(b.wanted_date || '') ? b.wanted_date : '';
    const wantedTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(b.wanted_time || '') ? b.wanted_time : '';
    if (wantedDate) {
      const today = new Date(Date.now() + 3600e3).toISOString().slice(0, 10); // Douala time
      const max = new Date(Date.now() + 31 * 864e5).toISOString().slice(0, 10);
      if (wantedDate < today || wantedDate > max) throw bad('wanted_date', M('Choisissez une date entre aujourd\'hui et dans 30 jours', 'Pick a date between today and 30 days from now'));
    }
    const payment = oneOf(b.payment_method, ['mtn_momo', 'orange_money', 'cod'], 'payment_method');
    if (payment === 'cod' && !st.cod) throw bad('payment_method', 'Le paiement à la livraison n\'est pas proposé');
    if (payment !== 'cod' && !payWay(st, momo, payment)) throw bad('payment_method', `${PROVIDERS[payment].fr} n'est pas proposé par cette boutique`);
    const raw = (Array.isArray(b.lines) ? b.lines : []).slice(0, 50);
    if (!raw.length) throw bad('lines', 'Votre panier est vide');
    const u = storeCustomer(db, ctx, c);
    const items = Object.fromEntries(marketRows(db, c, st, itemRows(db, c, st.store_id, { publishedOnly: true }), u?.id).map((i) => [i.id, i]));
    const lines = raw.map((l) => {
      const it = items[Number(l.product_id)];
      if (!it) throw bad('lines', 'Un article du panier n\'est plus en vente');
      const qty = int(l.qty, 'qty', { min: 1, def: 1 });
      if (qty > it.available) throw conflict('stock', en ? (it.available ? `Only ${it.available} "${it.name}" left` : `"${it.name}" has just been sold`) : (it.available ? `Il ne reste que ${it.available} « ${it.name} »` : `« ${it.name} » vient d'être vendu`));
      if (it.offer_id && qty > 1) { // an accepted offer is for one unit
        return [{ product_id: it.id, description: it.name, qty: 1, unit_price: it.price, total: it.price, list_price: it.list_price, price_note: 'offer', offer_id: it.offer_id },
          { product_id: it.id, description: it.name, qty: qty - 1, unit_price: it.list_price, total: (qty - 1) * it.list_price, list_price: it.list_price, price_note: '', offer_id: null }];
      }
      return [{ product_id: it.id, description: it.name, qty, unit_price: it.price, total: qty * it.price, list_price: it.list_price, price_note: it.promo_label, offer_id: it.offer_id }];
    }).flat();
    const subtotal = lines.reduce((t, l) => t + l.total, 0);
    const promo = str(b.promo_code, 30) ? codeDiscount(db, c, b.promo_code, subtotal, en) : null;
    const discount = promo?.amount || 0;
    const fee = delivery === 'pickup' ? 0 : st.delivery_fee_city; // delivery only in the shop's city, one price for every area
    const id = db.tx(() => {
      const customer = u?.id || customerFor(db, c, name, phone, str(b.email, 120), str(b.address, 300), str(b.city, 60));
      const number = nextNumber(db, c, `WEB-${now().slice(0, 4)}`, 4);
      const res = db.run(`INSERT INTO shop_web_orders (company_id, number, token, customer_id, name, phone, email, delivery, city, address, delivery_fee, subtotal, total, payment_method, note, created_at, updated_at,
          area, landmark, lat, lng, wanted_date, wanted_time, lang, discount, promo_code)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, c, number, crypto.randomBytes(12).toString('base64url'), customer, name, phone, str(b.email, 120), delivery,
      st.city, str(b.address, 300) || [area, landmark].filter(Boolean).join(', '), fee, subtotal, subtotal - discount + fee, payment, str(b.note, 500), now(), now(),
      area, landmark, hasPos ? lat : null, hasPos ? lng : null, wantedDate, wantedTime, en ? 'en' : 'fr', discount, promo?.code || '');
      const oid = Number(res.lastInsertRowid);
      for (const l of lines) {
        db.run('INSERT INTO shop_web_order_lines (order_id, product_id, description, qty, unit_price, total, list_price, price_note, offer_id) VALUES (?,?,?,?,?,?,?,?,?)', oid, l.product_id, l.description, l.qty, l.unit_price, l.total, l.list_price, l.price_note || '', l.offer_id || null);
        if (l.offer_id) db.run("UPDATE shop_web_reviews SET offer_status = 'used' WHERE id = ?", l.offer_id);
      }
      if (promo) db.run('UPDATE shop_web_codes SET uses = uses + 1 WHERE id = ?', promo.id);
      raiseAlert(db, bus, c, { kind: 'web_order', level: 'success', title: `Nouvelle commande en ligne ${number}`, body: `${name} · ${fcfa(subtotal - discount + fee)} · ${lines.map((l) => l.description).join(', ')}${wantedDate ? ` · ${delivery === 'pickup' ? 'retrait' : 'livraison'} le ${wantedDate.split('-').reverse().join('/')}${wantedTime ? ' à ' + wantedTime.replace(':', ' h ') : ''}` : ''}`, entity: 'web_order', entity_id: oid });
      return oid;
    });
    changed(c, id);
    return ctx.json(publicOrder(orderOf(db, c, id), co, st), 201);
  });
  const byToken = (ctx) => {
    const o = db.get('SELECT id, company_id FROM shop_web_orders WHERE token = ?', str(ctx.params.token, 40));
    if (!o) throw notFound('Commande introuvable');
    return { o: orderOf(db, o.company_id, o.id), c: o.company_id, st: webSettings(db, o.company_id) };
  };
  r.get('/api/store/orders/:token', (ctx) => { const { o, c, st } = byToken(ctx); return publicOrder(o, company(c), st); });

  // Mobile Money: a payment prompt on the customer's phone, checked until it is confirmed.
  r.post('/api/store/orders/:token/pay', async (ctx) => {
    const { o, c, st } = byToken(ctx);
    if (o.payment_status === 'paid') return publicOrder(o, company(c), st);
    if (o.status === 'cancelled') throw conflict('cancelled', 'Cette commande est annulée');
    const provider = oneOf(ctx.body.provider || o.payment_method, Object.keys(PROVIDERS), 'provider');
    if (payWay(st, momo, provider) === 'manual') throw conflict('manual', 'Payez au numéro marchand de la boutique puis indiquez l\'ID de la transaction');
    if (!momo.configured(provider)) throw conflict('momo_config', `${PROVIDERS[provider].fr} n'est pas encore activé pour cette boutique`);
    let phone; try { phone = normalizePhone(ctx.body.phone || o.phone); } catch { throw bad('phone', 'Numéro Mobile Money invalide'); }
    const res = await momo.requestPayment({ provider, phone, amount: o.total, reference: o.number, description: `${company(c).name} – commande ${o.number}` });
    db.run("UPDATE shop_web_orders SET payment_method = ?, payment_status = 'pending', momo_phone = ?, momo_ref = ?, momo_at = ?, updated_at = ? WHERE id = ?", provider, phone, res.providerRef, now(), now(), o.id);
    return publicOrder(orderOf(db, c, o.id), company(c), st);
  });
  r.get('/api/store/orders/:token/pay', async (ctx) => {
    const { o, c, st } = byToken(ctx);
    if (o.payment_status === 'pending' && o.momo_ref) {
      let s; try { s = await momo.checkStatus(o.payment_method, o.momo_ref); } catch { s = { status: 'pending' }; }
      if (s.status === 'successful') {
        db.run("UPDATE shop_web_orders SET payment_status = 'paid', momo_tx = ?, updated_at = ? WHERE id = ?", s.transactionId || '', now(), o.id);
        raiseAlert(db, bus, c, { kind: 'web_paid', level: 'success', title: `Commande ${o.number} payée`, body: `${fcfa(o.total)} par ${PROVIDERS[o.payment_method]?.fr || o.payment_method}`, entity: 'web_order_paid', entity_id: o.id });
        changed(c, o.id);
      } else if (s.status === 'failed' || Date.now() - Date.parse(o.momo_at) > 5 * 60e3) {
        db.run("UPDATE shop_web_orders SET payment_status = 'failed', updated_at = ? WHERE id = ?", now(), o.id);
      }
    }
    return publicOrder(orderOf(db, c, o.id), company(c), st);
  });

  // The customer has paid the merchant number from his phone and gives the transaction ID.
  r.post('/api/store/orders/:token/declare', (ctx) => {
    const { o, c, st } = byToken(ctx);
    if (o.payment_status === 'paid') return publicOrder(o, company(c), st);
    if (o.status === 'cancelled') throw conflict('cancelled', 'Cette commande est annulée');
    const provider = oneOf(ctx.body.provider || o.payment_method, Object.keys(PROVIDERS), 'provider');
    if (payWay(st, momo, provider) !== 'manual') throw conflict('not_manual', 'Ce mode de paiement ne se déclare pas');
    const tx = str(ctx.body.tx, 40).replace(/\s+/g, '');
    if (tx.length < 5) throw bad('tx', 'Indiquez l\'ID de la transaction reçu par SMS');
    let phone; try { phone = normalizePhone(ctx.body.phone || o.phone); } catch { throw bad('phone', 'Numéro Mobile Money invalide'); }
    db.run("UPDATE shop_web_orders SET payment_method = ?, payment_status = 'pending', momo_phone = ?, momo_tx = ?, momo_ref = NULL, pay_declared_at = ?, updated_at = ? WHERE id = ?", provider, phone, tx, now(), now(), o.id);
    raiseAlert(db, bus, c, { kind: 'web_pay_check', level: 'warning', title: `Paiement à vérifier : ${o.number}`, body: `${fcfa(o.total)} par ${PROVIDERS[provider].fr} · ID ${tx}`, entity: 'web_order_pay', entity_id: o.id });
    changed(c, o.id);
    return publicOrder(orderOf(db, c, o.id), company(c), st);
  });

  // ---------------- Back office ----------------
  // The shop checks its MTN / Orange merchant account and confirms (or not) a declared payment.
  r.post('/api/shop/web/orders/:id/payment', requirePerm('pos', 'sales'), (ctx) => {
    const c = cid(ctx); const o = orderOf(db, c, Number(ctx.params.id));
    const ok = !!ctx.body.received;
    if (o.payment_status === 'paid' && ok) return orderOf(db, c, o.id);
    db.run('UPDATE shop_web_orders SET payment_status = ?, updated_at = ? WHERE id = ?', ok ? 'paid' : 'failed', now(), o.id);
    audit(db, ctx, ok ? 'payment_confirmed' : 'payment_rejected', 'web_order', o.id, { tx: o.momo_tx, total: o.total });
    changed(c, o.id);
    return orderOf(db, c, o.id);
  });
  r.get('/api/shop/web/settings', requirePerm('read'), (ctx) => webSettings(db, cid(ctx)));
  r.put('/api/shop/web/settings', requirePerm('settings'), (ctx) => {
    const c = cid(ctx); const cur = webSettings(db, c); const b = ctx.body;
    const store = b.store_id ? db.get('SELECT id FROM shop_stores WHERE id = ? AND company_id = ?', b.store_id, c)?.id : cur.store_id;
    db.run(`UPDATE shop_web_settings SET enabled = ?, store_id = ?, tagline = ?, about = ?, whatsapp = ?, pickup_address = ?, city = ?, delivery_fee_city = ?, delivery_fee_other = ?, cod = ?, hours = ? WHERE company_id = ?`,
      b.enabled === undefined ? cur.enabled : (b.enabled ? 1 : 0), store || null, str(b.tagline ?? cur.tagline, 160), str(b.about ?? cur.about, 2000), str(b.whatsapp ?? cur.whatsapp, 30),
      str(b.pickup_address ?? cur.pickup_address, 300), str(b.city ?? cur.city, 60) || 'Douala', int(b.delivery_fee_city, 'delivery_fee_city', { min: 0, def: cur.delivery_fee_city }),
      int(b.delivery_fee_other, 'delivery_fee_other', { min: 0, def: cur.delivery_fee_other }), b.cod === undefined ? cur.cod : (b.cod ? 1 : 0), str(b.hours ?? cur.hours, 200), c);
    db.run('UPDATE shop_web_settings SET pay_mode = ?, mtn_merchant = ?, om_merchant = ?, merchant_name = ? WHERE company_id = ?', oneOf(b.pay_mode || cur.pay_mode, ['manual', 'api'], 'pay_mode'),
      str(b.mtn_merchant ?? cur.mtn_merchant, 40), str(b.om_merchant ?? cur.om_merchant, 40), str(b.merchant_name ?? cur.merchant_name, 80), c);
    db.run('UPDATE shop_web_settings SET tagline_en = ?, about_en = ?, hours_en = ? WHERE company_id = ?', str(b.tagline_en ?? cur.tagline_en, 160), str(b.about_en ?? cur.about_en, 2000), str(b.hours_en ?? cur.hours_en, 200), c);
    return webSettings(db, c);
  });
  r.get('/api/shop/web/items', requirePerm('read'), (ctx) => {
    const c = cid(ctx); const st = webSettings(db, c);
    return itemRows(db, c, st.store_id).map((i) => ({ ...i, photo: i.photos[0] || '', photos: undefined, defect_photos: undefined, n_photos: i.photos.length, specs: undefined }));
  });
  r.get('/api/shop/web/items/:id', requirePerm('read'), (ctx) => {
    const c = cid(ctx); const [it] = itemRows(db, c, webSettings(db, c).store_id, { id: Number(ctx.params.id) });
    if (!it) throw notFound('Article introuvable');
    return it;
  });
  r.put('/api/shop/web/items/:id', requirePerm('stock', 'settings'), (ctx) => {
    const c = cid(ctx); const id = Number(ctx.params.id); const b = ctx.body;
    if (!db.get('SELECT product_id FROM shop_items WHERE product_id = ? AND company_id = ?', id, c)) throw notFound('Article introuvable');
    db.run("INSERT OR IGNORE INTO shop_web_items (product_id, company_id, condition) VALUES (?, ?, 'occasion')", id, c);
    const cur = db.get('SELECT * FROM shop_web_items WHERE product_id = ?', id);
    const photos = Array.isArray(b.photos) ? b.photos.filter((p) => typeof p === 'string' && /^(data:image\/(jpeg|png|webp|svg\+xml);base64,|https?:\/\/|\/)/.test(p)).slice(0, 8) : parse(cur.photos, []);
    if (photos.reduce((t, p) => t + p.length, 0) > 4_000_000) throw bad('photos', 'Photos trop lourdes : 8 photos de 500 Ko au maximum');
    const okSrc = (p) => typeof p === 'string' && /^(data:image\/(jpeg|png|webp|svg\+xml);base64,|https?:\/\/|\/)/.test(p);
    const dphotos = Array.isArray(b.defect_photos) ? b.defect_photos.filter((d) => d && okSrc(d.src)).slice(0, 8).map((d) => ({ src: d.src, note: str(d.note, 140) })) : parse(cur.defect_photos, []);
    if ([...photos, ...dphotos.map((d) => d.src)].reduce((t, p) => t + p.length, 0) > 7_000_000) throw bad('photos', 'Photos trop lourdes : réduisez le nombre de photos');
    db.run('UPDATE shop_web_items SET defect_photos = ? WHERE product_id = ?', JSON.stringify(dphotos), id);
    const specs = Array.isArray(b.specs) ? b.specs.filter((s) => Array.isArray(s) && s[0]).slice(0, 30).map(([k, v]) => [str(k, 60), str(v, 200)]) : parse(cur.specs, []);
    const defects = Array.isArray(b.defects) ? [...new Set(b.defects.filter((k) => DEFECTS[k]))] : parse(cur.defects, []);
    const grade = b.grade === undefined ? cur.grade : (b.grade && GRADES[b.grade] ? b.grade : '');
    db.run(`UPDATE shop_web_items SET grade = ?, defects = ?, defects_note = ?, description_en = ? WHERE product_id = ?`, grade, JSON.stringify(defects),
      str(b.defects_note ?? cur.defects_note, 500), str(b.description_en ?? cur.description_en, 4000), id);
    db.run(`UPDATE shop_web_items SET published = ?, featured = ?, brand = ?, condition = ?, origin = ?, warranty_months = ?, new_price = ?, description = ?, specs = ?, photos = ? WHERE product_id = ?`,
      b.published === undefined ? cur.published : (b.published ? 1 : 0), b.featured === undefined ? cur.featured : (b.featured ? 1 : 0), str(b.brand ?? cur.brand, 60),
      b.condition ? oneOf(b.condition, Object.keys(CONDITIONS), 'condition') : cur.condition, str(b.origin ?? cur.origin, 60), int(b.warranty_months, 'warranty_months', { min: 0, def: cur.warranty_months }),
      int(b.new_price, 'new_price', { min: 0, def: cur.new_price }), str(b.description ?? cur.description, 4000), JSON.stringify(specs), JSON.stringify(photos), id);
    audit(db, ctx, 'update', 'web_item', id, { published: b.published });
    bus.emit(c, 'change', { entity: 'web_item', id });
    return itemRows(db, c, webSettings(db, c).store_id, { id })[0];
  });

  r.get('/api/shop/web/orders', requirePerm('pos', 'sales', 'read'), (ctx) => {
    const c = cid(ctx); const status = str(ctx.query.status, 20);
    const rows = db.all(`SELECT o.*, (SELECT COUNT(*) FROM shop_web_order_lines WHERE order_id = o.id) n_lines, (SELECT GROUP_CONCAT(description, ', ') FROM shop_web_order_lines WHERE order_id = o.id) items
      FROM shop_web_orders o WHERE o.company_id = ? ${status === 'open' ? `AND o.status IN ${OPEN}` : status ? 'AND o.status = ?' : ''} ORDER BY o.created_at DESC LIMIT 500`, ...(status && status !== 'open' ? [c, status] : [c]));
    const counts = Object.fromEntries(db.all('SELECT status, COUNT(*) n FROM shop_web_orders WHERE company_id = ? GROUP BY status', c).map((x) => [x.status, x.n]));
    return { rows, counts };
  });
  r.get('/api/shop/web/orders/:id', requirePerm('pos', 'sales', 'read'), (ctx) => {
    const c = cid(ctx); const o = orderOf(db, c, Number(ctx.params.id));
    const st = webSettings(db, c);
    o.lines = o.lines.map((l) => ({ ...l, stock: db.get('SELECT qty FROM shop_stock WHERE store_id = ? AND product_id = ?', st.store_id, l.product_id)?.qty || 0 }));
    return o;
  });
  r.post('/api/shop/web/orders/:id/status', requirePerm('pos', 'sales'), (ctx) => {
    const c = cid(ctx); const o = orderOf(db, c, Number(ctx.params.id)); const b = ctx.body;
    const to = oneOf(b.status, ORDER_STATUS, 'status');
    if (['delivered', 'cancelled'].includes(o.status)) throw conflict('closed', 'Cette commande est déjà clôturée');
    if (to === o.status) return orderOf(db, c, o.id);
    if (to === 'cancelled' && o.payment_status === 'paid') audit(db, ctx, 'refund_needed', 'web_order', o.id, { total: o.total });
    db.tx(() => {
      let saleId = null;
      if (to === 'delivered') {
        // The sale is recorded on the "Boutique en ligne" register: stock out, loyalty points, cash session and accounting.
        const st = webSettings(db, c);
        const { user, session } = webSession(db, bus, c, st.store_id);
        const method = o.payment_status === 'paid' ? o.payment_method : oneOf(b.payment_method || 'cash', ['cash', 'mtn_momo', 'orange_money', 'card'], 'payment_method');
        // Online prices (promotion, deal of the day, accepted offer, promo code) were approved by the shop: recorded as is.
        const special = o.discount > 0 || o.lines.some((l) => l.list_price && l.unit_price !== l.list_price);
        const wctx = { ...ctx, user: { ...user, role: special ? 'manager' : 'cashier' } };
        saleId = S.createSale(db, bus, wctx, company(c), {
          session_id: session.id, customer_id: o.customer_id, note: `Commande en ligne ${o.number}${o.promo_code ? ` · code ${o.promo_code}` : ''}`, discount_amount: o.discount || 0,
          lines: o.lines.map((l) => ({ product_id: l.product_id, qty: l.qty, ...(l.list_price && l.unit_price !== l.list_price ? { price_override: l.unit_price } : {}) })),
          payments: [{ method, amount: o.subtotal - (o.discount || 0), reference: o.momo_tx || o.number }],
        });
      }
      db.run(`UPDATE shop_web_orders SET status = ?, sale_id = COALESCE(?, sale_id), payment_status = CASE WHEN ? = 'delivered' AND payment_status != 'paid' THEN 'paid' ELSE payment_status END,
        staff_note = CASE WHEN ? != '' THEN ? ELSE staff_note END, updated_at = ? WHERE id = ?`, to, saleId, to, str(b.note, 300), str(b.note, 300), now(), o.id);
    });
    audit(db, ctx, to, 'web_order', o.id);
    changed(c, o.id);
    return orderOf(db, c, o.id);
  });
}

/** Condition, defects and warranty of each sold article, for receipts and labels. */
export function webInfoFor(db, productIds) {
  const ids = [...new Set(productIds.filter(Boolean).map(Number))];
  if (!ids.length) return {};
  const out = {};
  for (const r of db.all(`SELECT product_id, condition, grade, defects, defects_note, warranty_months FROM shop_web_items WHERE product_id IN (${ids.map(() => '?').join(',')})`, ...ids)) {
    const it = { ...r, defects: parse(r.defects, []) };
    out[r.product_id] = { condition: it.condition, line: conditionLine(it), warranty_months: it.warranty_months };
  }
  return out;
}
