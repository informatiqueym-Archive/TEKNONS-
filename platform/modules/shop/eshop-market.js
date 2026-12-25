// Marketplace features of the online store: customer accounts (phone number +
// SMS code), favourites, reviews / questions / price offers on articles,
// promotions (till promotions shown online with a countdown, deal of the day,
// promo codes) and the online price of each article for each customer.
import crypto from 'node:crypto';
import { requirePerm } from '../../core/auth.js';
import { bad, notFound, conflict, forbidden } from '../../core/errors.js';
import { str, int, oneOf } from '../../core/validate.js';
import { now } from '../../core/schema.js';
import { raiseAlert, audit } from '../../core/alerts.js';
import { fcfa } from '../../core/format.js';
import { normalizePhone } from '../../core/payments/mobile-money.js';
import { promoApplies, promoAmount } from '../../public/js/shop-pricing.js';
import * as S from './sales.js';

export function migrateMarket(db) {
  db.migrate('shop-web-003', `
    CREATE TABLE shop_web_auth (
      id INTEGER PRIMARY KEY, company_id INTEGER NOT NULL, phone TEXT NOT NULL, code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
    );
    CREATE INDEX shop_web_auth_p ON shop_web_auth(company_id, phone);
    CREATE TABLE shop_web_sessions (
      token_hash TEXT PRIMARY KEY, company_id INTEGER NOT NULL, partner_id INTEGER NOT NULL, created_at TEXT NOT NULL, last_at TEXT NOT NULL
    );
    CREATE TABLE shop_web_favorites (
      partner_id INTEGER NOT NULL, product_id INTEGER NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (partner_id, product_id)
    );
    CREATE TABLE shop_web_reviews (
      id INTEGER PRIMARY KEY,
      company_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      partner_id INTEGER,
      author TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('review','question','offer')),
      rating INTEGER,                      -- 1..5, reviews only
      body TEXT NOT NULL DEFAULT '',
      offer_price INTEGER,                 -- "make an offer"
      offer_status TEXT CHECK (offer_status IN ('pending','accepted','refused','used')),
      verified INTEGER NOT NULL DEFAULT 0, -- the author bought this article
      reply TEXT NOT NULL DEFAULT '',
      reply_at TEXT,
      hidden INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE INDEX shop_web_reviews_p ON shop_web_reviews(product_id, created_at);
    CREATE TABLE shop_web_codes (
      id INTEGER PRIMARY KEY, company_id INTEGER NOT NULL, code TEXT NOT NULL, label TEXT NOT NULL DEFAULT '',
      kind TEXT NOT NULL CHECK (kind IN ('percent','amount')), value INTEGER NOT NULL, min_total INTEGER NOT NULL DEFAULT 0,
      ends_at TEXT, max_uses INTEGER NOT NULL DEFAULT 0, uses INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL,
      UNIQUE (company_id, code)
    );
    ALTER TABLE shop_web_settings ADD COLUMN deal_product_id INTEGER;
    ALTER TABLE shop_web_settings ADD COLUMN deal_price INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE shop_web_settings ADD COLUMN deal_ends_at TEXT;
    ALTER TABLE shop_web_orders ADD COLUMN discount INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE shop_web_orders ADD COLUMN promo_code TEXT NOT NULL DEFAULT '';
    ALTER TABLE shop_web_order_lines ADD COLUMN list_price INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE shop_web_order_lines ADD COLUMN price_note TEXT NOT NULL DEFAULT '';
    ALTER TABLE shop_web_order_lines ADD COLUMN offer_id INTEGER;
  `);
}

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const endOfDay = (d) => `${d}T22:59:59.000Z`; // 23:59 in Douala (UTC+1)

// ---------------- Online prices ----------------
/**
 * Adds to each article row its online price: the best of the till promotion,
 * the deal of the day and the customer's accepted offer.
 * Sets price, was_price, promo_label, promo_ends, deal, offer_id.
 */
export function applyOnlinePrices(db, cid, rows, st, partnerId) {
  const today = new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
  const promos = S.activePromos(db, cid).filter((p) => ['percent', 'price'].includes(p.kind));
  const dealOn = st.deal_product_id && st.deal_ends_at && st.deal_ends_at > now() && st.deal_price > 0;
  const offers = partnerId ? Object.fromEntries(db.all("SELECT id, product_id, offer_price FROM shop_web_reviews WHERE company_id = ? AND partner_id = ? AND kind = 'offer' AND offer_status = 'accepted'", cid, partnerId).map((o) => [o.product_id, o])) : {};
  for (const r of rows) {
    const base = r.price; let best = base; let label = ''; let ends = null; let deal = false; let offerId = null;
    for (const p of promos) {
      if (!promoApplies(p, { product_id: r.id, category_id: r.category_id }, today)) continue;
      const v = base - promoAmount(p, 1, base);
      if (v < best) { best = v; label = p.name; ends = p.end_date ? endOfDay(p.end_date) : null; }
    }
    if (dealOn && Number(st.deal_product_id) === r.id && st.deal_price < best) { best = st.deal_price; label = 'deal'; ends = st.deal_ends_at; deal = true; }
    const o = offers[r.id];
    if (o && o.offer_price < best) { best = o.offer_price; label = 'offer'; ends = null; deal = false; offerId = o.id; }
    r.list_price = base; r.price = best; r.was_price = best < base ? base : 0; r.promo_label = label; r.promo_ends = ends; r.deal = deal; r.offer_id = offerId;
  }
  return rows;
}

/** Average stars and number of reviews per article. */
export function ratingsMap(db, cid) {
  const out = {};
  for (const r of db.all("SELECT product_id, AVG(rating) avg, COUNT(*) n FROM shop_web_reviews WHERE company_id = ? AND kind = 'review' AND hidden = 0 GROUP BY product_id", cid)) out[r.product_id] = { rating: Math.round(r.avg * 10) / 10, reviews: r.n };
  for (const r of db.all("SELECT product_id, COUNT(*) n FROM shop_web_reviews WHERE company_id = ? AND kind != 'review' AND hidden = 0 GROUP BY product_id", cid)) (out[r.product_id] ||= { rating: 0, reviews: 0 }).comments = r.n;
  return out;
}

/** The signed-in customer of the public store, from the X-Store-Token header. */
export function storeCustomer(db, ctx, cid) {
  const t = ctx.req.headers['x-store-token'];
  if (!t || typeof t !== 'string' || t.length > 100) return null;
  const s = db.get('SELECT * FROM shop_web_sessions WHERE token_hash = ? AND company_id = ?', sha(t), cid);
  if (!s) return null;
  if (Date.now() - Date.parse(s.last_at) > 3600e3) db.run('UPDATE shop_web_sessions SET last_at = ? WHERE token_hash = ?', now(), s.token_hash);
  return db.get('SELECT id, name, phone, email, address, city FROM partners WHERE id = ? AND company_id = ?', s.partner_id, cid);
}

/** Price check of a promo code against a cart subtotal. */
export function codeDiscount(db, cid, code, subtotal, en) {
  const c = db.get('SELECT * FROM shop_web_codes WHERE company_id = ? AND code = ? AND active = 1', cid, String(code || '').trim().toUpperCase());
  const M = (fr, e) => (en ? e : fr);
  if (!c) throw bad('promo_code', M('Ce code promo n\'existe pas', 'This promo code does not exist'));
  if (c.ends_at && c.ends_at < now()) throw bad('promo_code', M('Ce code promo a expiré', 'This promo code has expired'));
  if (c.max_uses && c.uses >= c.max_uses) throw bad('promo_code', M('Ce code promo a déjà été utilisé au maximum', 'This promo code has been fully used'));
  if (subtotal < c.min_total) throw bad('promo_code', M(`Code valable dès ${fcfa(c.min_total)} d'achat`, `Code valid from ${fcfa(c.min_total)}`));
  const amount = Math.min(subtotal, c.kind === 'percent' ? Math.round(subtotal * c.value / 100) : c.value);
  return { code: c.code, label: c.label, kind: c.kind, value: c.value, amount, id: c.id };
}

export function marketRoutes(r, { db, bus, momo, shopId, itemRows, publicItem, customerFor, webSettings }) {
  const cid = (ctx) => ctx.user.company_id;
  const me = (ctx) => { const { c } = shopId(ctx); const u = storeCustomer(db, ctx, c); if (!u) throw forbidden('Connectez-vous avec votre numéro de téléphone'); return { c, u }; };

  // ---------------- Accounts: phone number + SMS code ----------------
  r.post('/api/store/auth/start', (ctx) => {
    const { c } = shopId(ctx); const en = ctx.body.lang === 'en';
    let phone; try { phone = normalizePhone(ctx.body.phone); } catch { throw bad('phone', en ? 'Invalid phone number' : 'Numéro de téléphone invalide'); }
    const recent = db.get('SELECT COUNT(*) n FROM shop_web_auth WHERE company_id = ? AND phone = ? AND created_at > ?', c, phone, new Date(Date.now() - 3600e3).toISOString()).n;
    if (recent >= 5) throw conflict('too_many', en ? 'Too many codes requested, try again in an hour' : 'Trop de codes demandés, réessayez dans une heure');
    const code = String(crypto.randomBytes(4).readUInt32BE(0) % 1000000).padStart(6, '0');
    db.run('INSERT INTO shop_web_auth (company_id, phone, code_hash, expires_at, created_at) VALUES (?,?,?,?,?)', c, phone, sha(`${phone}:${code}`), new Date(Date.now() + 10 * 60e3).toISOString(), now());
    // Real SMS goes through the SMS provider configured at installation; the demo shows the code on screen.
    const demo = momo.mode === 'simulation';
    if (!demo && typeof globalThis.sendSms === 'function') globalThis.sendSms(phone, `Votre code : ${code}`);
    const known = !!db.get("SELECT p.id FROM partners p JOIN shop_customers sc ON sc.partner_id = p.id WHERE p.company_id = ? AND substr(REPLACE(REPLACE(REPLACE(p.phone, ' ', ''), '+', ''), '-', ''), -9) = substr(?, -9)", c, phone);
    return { sent: true, phone, known, ...(demo ? { demo_code: code } : {}) };
  });
  r.post('/api/store/auth/verify', (ctx) => {
    const { c } = shopId(ctx); const en = ctx.body.lang === 'en';
    let phone; try { phone = normalizePhone(ctx.body.phone); } catch { throw bad('phone', en ? 'Invalid phone number' : 'Numéro de téléphone invalide'); }
    const a = db.get('SELECT * FROM shop_web_auth WHERE company_id = ? AND phone = ? ORDER BY id DESC LIMIT 1', c, phone);
    if (!a || a.expires_at < now()) throw bad('code', en ? 'The code has expired, ask for a new one' : 'Le code a expiré, demandez-en un nouveau');
    if (a.tries >= 5) throw bad('code', en ? 'Too many attempts, ask for a new code' : 'Trop d\'essais, demandez un nouveau code');
    if (sha(`${phone}:${String(ctx.body.code || '').trim()}`) !== a.code_hash) { db.run('UPDATE shop_web_auth SET tries = tries + 1 WHERE id = ?', a.id); throw bad('code', en ? 'Wrong code' : 'Code incorrect'); }
    db.run('DELETE FROM shop_web_auth WHERE company_id = ? AND phone = ?', c, phone);
    const pid = customerFor(db, c, str(ctx.body.name, 120) || (en ? 'Customer' : 'Client'), phone, '', '', '');
    if (str(ctx.body.name, 120)) db.run("UPDATE partners SET name = ? WHERE id = ? AND name IN ('Client', 'Customer')", str(ctx.body.name, 120), pid);
    const token = crypto.randomBytes(24).toString('base64url');
    db.run('INSERT INTO shop_web_sessions (token_hash, company_id, partner_id, created_at, last_at) VALUES (?,?,?,?,?)', sha(token), c, pid, now(), now());
    return { token, customer: db.get('SELECT id, name, phone FROM partners WHERE id = ?', pid) };
  });
  r.post('/api/store/auth/logout', (ctx) => { const t = ctx.req.headers['x-store-token']; if (t) db.run('DELETE FROM shop_web_sessions WHERE token_hash = ?', sha(t)); return { ok: true }; });

  r.get('/api/store/me', (ctx) => {
    const { c, u } = me(ctx); const st = webSettings(db, c);
    const orders = db.all('SELECT number, token, status, payment_status, payment_method, total, created_at, wanted_date, wanted_time, delivery, (SELECT GROUP_CONCAT(description, \', \') FROM shop_web_order_lines WHERE order_id = o.id) items FROM shop_web_orders o WHERE company_id = ? AND customer_id = ? ORDER BY created_at DESC LIMIT 50', c, u.id);
    const favIds = db.all('SELECT product_id FROM shop_web_favorites WHERE partner_id = ? ORDER BY created_at DESC', u.id).map((x) => x.product_id);
    const items = applyOnlinePrices(db, c, itemRows(db, c, st.store_id, { publishedOnly: true }), st, u.id);
    const byId = Object.fromEntries(items.map((i) => [i.id, i]));
    const offers = db.all("SELECT r.id, r.product_id, r.offer_price, r.offer_status, r.reply, r.created_at, p.name FROM shop_web_reviews r JOIN products p ON p.id = r.product_id WHERE r.company_id = ? AND r.partner_id = ? AND r.kind = 'offer' ORDER BY r.created_at DESC", c, u.id);
    const store = db.get('SELECT points, wallet, bonus FROM shop_customers WHERE partner_id = ?', u.id) || {};
    return { customer: { ...u, points: store.points || 0 }, orders, favorites: favIds.filter((id) => byId[id]).map((id) => publicItem(byId[id])), offers };
  });
  r.put('/api/store/me', (ctx) => {
    const { u } = me(ctx);
    db.run('UPDATE partners SET name = ?, email = ? WHERE id = ?', str(ctx.body.name, 120) || u.name, str(ctx.body.email, 120), u.id);
    return { ok: true };
  });
  r.post('/api/store/favorites/:id', (ctx) => {
    const { c, u } = me(ctx); const pid = Number(ctx.params.id);
    if (!db.get('SELECT product_id FROM shop_web_items WHERE product_id = ? AND company_id = ?', pid, c)) throw notFound('Article introuvable');
    if (ctx.body.on === false) db.run('DELETE FROM shop_web_favorites WHERE partner_id = ? AND product_id = ?', u.id, pid);
    else db.run('INSERT OR IGNORE INTO shop_web_favorites (partner_id, product_id, created_at) VALUES (?,?,?)', u.id, pid, now());
    return { favorites: db.all('SELECT product_id FROM shop_web_favorites WHERE partner_id = ?', u.id).map((x) => x.product_id) };
  });

  // ---------------- Reviews, questions and offers ----------------
  r.get('/api/store/items/:id/reviews', (ctx) => {
    const { c } = shopId(ctx); const u = storeCustomer(db, ctx, c);
    const rows = db.all(`SELECT id, author, kind, rating, body, offer_price, offer_status, verified, reply, reply_at, created_at, partner_id FROM shop_web_reviews
      WHERE company_id = ? AND product_id = ? AND hidden = 0 ORDER BY created_at DESC LIMIT 200`, c, Number(ctx.params.id));
    const canReview = u ? !!db.get(`SELECT l.id FROM shop_web_order_lines l JOIN shop_web_orders o ON o.id = l.order_id WHERE o.company_id = ? AND o.customer_id = ? AND l.product_id = ? AND o.status = 'delivered'`, c, u.id, Number(ctx.params.id))
      || !!db.get('SELECT l.id FROM shop_sale_lines l JOIN shop_sales s ON s.id = l.sale_id WHERE s.company_id = ? AND s.customer_id = ? AND l.product_id = ? AND s.status = \'completed\'', c, u.id, Number(ctx.params.id)) : false;
    // Offers are private: a customer sees only their own; others see that an offer was made.
    return { can_review: canReview, signed_in: !!u, rows: rows.map((x) => ({ ...x, mine: !!u && x.partner_id === u.id, offer_price: x.kind === 'offer' && !(u && x.partner_id === u.id) ? null : x.offer_price, partner_id: undefined })) };
  });
  r.post('/api/store/items/:id/reviews', (ctx) => {
    const { c, u } = me(ctx); const st = webSettings(db, c); const b = ctx.body; const en = b.lang === 'en'; const M = (fr, e) => (en ? e : fr);
    const [it] = applyOnlinePrices(db, c, itemRows(db, c, st.store_id, { publishedOnly: true, id: Number(ctx.params.id) }), st, u.id);
    if (!it) throw notFound(M('Article introuvable', 'Item not found'));
    const kind = oneOf(b.kind, ['review', 'question', 'offer'], 'kind');
    const body = str(b.body, 1500);
    let rating = null; let offer = null; let verified = 0;
    const bought = !!db.get(`SELECT l.id FROM shop_web_order_lines l JOIN shop_web_orders o ON o.id = l.order_id WHERE o.company_id = ? AND o.customer_id = ? AND l.product_id = ? AND o.status = 'delivered'`, c, u.id, it.id)
      || !!db.get("SELECT l.id FROM shop_sale_lines l JOIN shop_sales s ON s.id = l.sale_id WHERE s.company_id = ? AND s.customer_id = ? AND l.product_id = ? AND s.status = 'completed'", c, u.id, it.id);
    if (kind === 'review') {
      if (!bought) throw forbidden(M('Seuls les clients qui ont acheté cet article peuvent donner une note', 'Only customers who bought this item can rate it'));
      rating = int(b.rating, 'rating', { min: 1 }); if (rating > 5) throw bad('rating', M('Note de 1 à 5', 'Rating from 1 to 5')); verified = 1;
      if (db.get("SELECT id FROM shop_web_reviews WHERE partner_id = ? AND product_id = ? AND kind = 'review'", u.id, it.id)) throw conflict('dup', M('Vous avez déjà donné votre avis sur cet article', 'You already reviewed this item'));
    } else if (kind === 'offer') {
      offer = int(b.offer_price, 'offer_price', { min: 1 });
      if (offer >= it.price) throw bad('offer_price', M('Votre offre doit être inférieure au prix affiché', 'Your offer must be below the listed price'));
      if (offer < Math.round(it.list_price * 0.4)) throw bad('offer_price', M('Offre trop basse : proposez un prix raisonnable', 'Offer too low: propose a reasonable price'));
      if (db.get("SELECT id FROM shop_web_reviews WHERE partner_id = ? AND product_id = ? AND kind = 'offer' AND offer_status = 'pending'", u.id, it.id)) throw conflict('dup', M('Vous avez déjà une offre en attente sur cet article', 'You already have a pending offer on this item'));
      verified = bought ? 1 : 0;
    } else {
      if (!body) throw bad('body', M('Écrivez votre question ou votre commentaire', 'Write your question or comment'));
      verified = bought ? 1 : 0;
    }
    const author = (u.name || 'Client').split(' ').slice(0, 2).map((w, i) => (i ? `${w[0]}.` : w)).join(' ');
    const res = db.run('INSERT INTO shop_web_reviews (company_id, product_id, partner_id, author, kind, rating, body, offer_price, offer_status, verified, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      c, it.id, u.id, author, kind, rating, body, offer, kind === 'offer' ? 'pending' : null, verified, now());
    raiseAlert(db, bus, c, { kind: 'web_review', level: kind === 'offer' ? 'warning' : 'info',
      title: kind === 'offer' ? `Offre de prix : ${fcfa(offer)} pour ${it.name}` : kind === 'review' ? `Nouvel avis ${rating}/5 sur ${it.name}` : `Question sur ${it.name}`,
      body: `${u.name} (${u.phone})${body ? ` : ${body.slice(0, 120)}` : ''}`, entity: 'web_review', entity_id: Number(res.lastInsertRowid) });
    bus.emit(c, 'change', { entity: 'web_review', id: Number(res.lastInsertRowid) });
    return ctx.json({ id: Number(res.lastInsertRowid) }, 201);
  });

  // ---------------- Promo codes (public check) ----------------
  r.post('/api/store/promo-check', (ctx) => {
    const { c } = shopId(ctx);
    return codeDiscount(db, c, ctx.body.code, int(ctx.body.subtotal, 'subtotal', { min: 0, def: 0 }), ctx.body.lang === 'en');
  });

  // ---------------- Back office ----------------
  r.get('/api/shop/web/reviews', requirePerm('pos', 'sales', 'read'), (ctx) => {
    const c = cid(ctx); const kind = str(ctx.query.kind, 20);
    const where = kind === 'offer_pending' ? "AND r.kind = 'offer' AND r.offer_status = 'pending'" : kind === 'unanswered' ? "AND r.kind = 'question' AND r.reply = ''" : kind ? 'AND r.kind = ?' : '';
    const rows = db.all(`SELECT r.*, p.name product, i.retail_price price, pa.phone FROM shop_web_reviews r JOIN products p ON p.id = r.product_id JOIN shop_items i ON i.product_id = r.product_id LEFT JOIN partners pa ON pa.id = r.partner_id
      WHERE r.company_id = ? ${where} ORDER BY r.created_at DESC LIMIT 300`, ...(kind && !['offer_pending', 'unanswered'].includes(kind) ? [c, kind] : [c]));
    const counts = db.get(`SELECT SUM(kind = 'offer' AND offer_status = 'pending') offers, SUM(kind = 'question' AND reply = '') questions, SUM(kind = 'review') reviews, COUNT(*) total FROM shop_web_reviews WHERE company_id = ?`, c);
    return { rows, counts };
  });
  r.post('/api/shop/web/reviews/:id', requirePerm('pos', 'sales'), (ctx) => {
    const c = cid(ctx); const b = ctx.body;
    const x = db.get('SELECT * FROM shop_web_reviews WHERE id = ? AND company_id = ?', Number(ctx.params.id), c);
    if (!x) throw notFound('Message introuvable');
    if (b.reply !== undefined) db.run('UPDATE shop_web_reviews SET reply = ?, reply_at = ? WHERE id = ?', str(b.reply, 1500), now(), x.id);
    if (b.hidden !== undefined) db.run('UPDATE shop_web_reviews SET hidden = ? WHERE id = ?', b.hidden ? 1 : 0, x.id);
    if (b.offer_status) {
      if (x.kind !== 'offer') throw bad('offer_status', 'Ce message n\'est pas une offre');
      if (x.offer_status !== 'pending') throw conflict('done', 'Cette offre a déjà reçu une réponse');
      const st = oneOf(b.offer_status, ['accepted', 'refused'], 'offer_status');
      if (st === 'accepted' && ctx.user.role === 'cashier') throw forbidden('Seul le gérant ou le propriétaire accepte une offre de prix');
      db.run('UPDATE shop_web_reviews SET offer_status = ?, reply = CASE WHEN ? != \'\' THEN ? ELSE reply END, reply_at = ? WHERE id = ?', st, str(b.reply, 1500), str(b.reply, 1500), now(), x.id);
      audit(db, ctx, `offer_${st}`, 'web_review', x.id, { offer_price: x.offer_price });
    }
    bus.emit(c, 'change', { entity: 'web_review', id: x.id });
    return db.get('SELECT * FROM shop_web_reviews WHERE id = ?', x.id);
  });

  r.get('/api/shop/web/codes', requirePerm('read'), (ctx) => db.all('SELECT * FROM shop_web_codes WHERE company_id = ? ORDER BY active DESC, created_at DESC', cid(ctx)));
  r.post('/api/shop/web/codes', requirePerm('settings'), (ctx) => {
    const c = cid(ctx); const b = ctx.body;
    const code = str(b.code, 30).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (code.length < 3) throw bad('code', 'Code de 3 caractères minimum (lettres et chiffres)');
    const kind = oneOf(b.kind, ['percent', 'amount'], 'kind');
    const value = int(b.value, 'value', { min: 1 }); if (kind === 'percent' && value > 90) throw bad('value', 'Pourcentage entre 1 et 90');
    try {
      db.run('INSERT INTO shop_web_codes (company_id, code, label, kind, value, min_total, ends_at, max_uses, created_at) VALUES (?,?,?,?,?,?,?,?,?)', c, code, str(b.label, 120), kind, value,
        int(b.min_total, 'min_total', { min: 0, def: 0 }), /^\d{4}-\d{2}-\d{2}$/.test(b.ends_on || '') ? endOfDay(b.ends_on) : null, int(b.max_uses, 'max_uses', { min: 0, def: 0 }), now());
    } catch { throw conflict('dup', 'Ce code existe déjà'); }
    return ctx.json(db.get('SELECT * FROM shop_web_codes WHERE company_id = ? AND code = ?', c, code), 201);
  });
  r.put('/api/shop/web/codes/:id', requirePerm('settings'), (ctx) => {
    db.run('UPDATE shop_web_codes SET active = ? WHERE id = ? AND company_id = ?', ctx.body.active ? 1 : 0, Number(ctx.params.id), cid(ctx));
    return { ok: true };
  });
  r.put('/api/shop/web/deal', requirePerm('settings'), (ctx) => {
    const c = cid(ctx); const b = ctx.body; webSettings(db, c);
    if (!b.product_id) { db.run('UPDATE shop_web_settings SET deal_product_id = NULL, deal_ends_at = NULL WHERE company_id = ?', c); return webSettings(db, c); }
    const it = db.get('SELECT retail_price FROM shop_items WHERE product_id = ? AND company_id = ?', Number(b.product_id), c);
    if (!it) throw notFound('Article introuvable');
    const price = int(b.price, 'price', { min: 1 });
    if (price >= it.retail_price) throw bad('price', 'Le prix du jour doit être inférieur au prix normal');
    const hours = int(b.hours, 'hours', { min: 1, max: 168, def: 24 });
    db.run('UPDATE shop_web_settings SET deal_product_id = ?, deal_price = ?, deal_ends_at = ? WHERE company_id = ?', Number(b.product_id), price, new Date(Date.now() + hours * 3600e3).toISOString(), c);
    audit(db, ctx, 'deal', 'product', Number(b.product_id), { price, hours });
    return webSettings(db, c);
  });
}
