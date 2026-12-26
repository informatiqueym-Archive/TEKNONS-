// Private chat between a customer and the shop about one article, from the
// online store. Every conversation is tied to an article, so the shop sees at
// once which item the customer is talking about. A tap on "Call" is noted in
// the same conversation before the phone call starts.
import { requirePerm } from '../../core/auth.js';
import { bad, notFound, forbidden } from '../../core/errors.js';
import { str, oneOf } from '../../core/validate.js';
import { now } from '../../core/schema.js';
import { raiseAlert } from '../../core/alerts.js';
import { storeCustomer } from './eshop-market.js';

export function migrateChat(db) {
  db.migrate('shop-web-chat-001', `
    CREATE TABLE shop_web_chat (
      id INTEGER PRIMARY KEY, company_id INTEGER NOT NULL, partner_id INTEGER NOT NULL, product_id INTEGER NOT NULL,
      sender TEXT NOT NULL CHECK (sender IN ('customer','shop')),
      kind TEXT NOT NULL DEFAULT 'text' CHECK (kind IN ('text','call','whatsapp')),
      body TEXT NOT NULL DEFAULT '', user_id INTEGER,
      read_at TEXT,                                   -- read by the other side
      created_at TEXT NOT NULL
    );
    CREATE INDEX shop_web_chat_c ON shop_web_chat(company_id, partner_id, product_id, id);
  `);
}

const itemOf = (db, c, id) => db.get(`SELECT p.id, p.name, i.retail_price price, (SELECT photos FROM shop_web_items WHERE product_id = p.id) photos
  FROM shop_items i JOIN products p ON p.id = i.product_id WHERE i.company_id = ? AND p.id = ?`, c, id);
const pic = (r) => { try { return JSON.parse(r?.photos || '[]')[0] || ''; } catch { return ''; } };
const pub = (m) => ({ id: m.id, sender: m.sender, kind: m.kind, body: m.body, created_at: m.created_at, read: !!m.read_at });

export function chatRoutes(r, { db, bus, shopId }) {
  const cid = (ctx) => ctx.user.company_id;
  const me = (ctx) => { const { c } = shopId(ctx); const u = storeCustomer(db, ctx, c); if (!u) throw forbidden('Connectez-vous avec votre numéro de téléphone'); return { c, u }; };
  const changed = (c, partner, product) => bus.emit(c, 'change', { entity: 'web_chat', id: partner, product });

  // ---------------- Customer side ----------------
  r.get('/api/store/chat', (ctx) => {
    const { c, u } = me(ctx);
    const rows = db.all(`SELECT m.product_id, MAX(m.id) last_id, SUM(m.sender = 'shop' AND m.read_at IS NULL) unread FROM shop_web_chat m
      WHERE m.company_id = ? AND m.partner_id = ? GROUP BY m.product_id ORDER BY last_id DESC`, c, u.id);
    return rows.map((x) => { const it = itemOf(db, c, x.product_id); const last = db.get('SELECT * FROM shop_web_chat WHERE id = ?', x.last_id);
      return { product_id: x.product_id, name: it?.name || '', photo: pic(it), price: it?.price || 0, unread: x.unread, last: pub(last) }; });
  });
  r.get('/api/store/chat/:product', (ctx) => {
    const { c, u } = me(ctx); const p = Number(ctx.params.product);
    db.run("UPDATE shop_web_chat SET read_at = ? WHERE company_id = ? AND partner_id = ? AND product_id = ? AND sender = 'shop' AND read_at IS NULL", now(), c, u.id, p);
    return db.all('SELECT * FROM shop_web_chat WHERE company_id = ? AND partner_id = ? AND product_id = ? ORDER BY id', c, u.id, p).map(pub);
  });
  r.post('/api/store/chat/:product', (ctx) => {
    const { c, u } = me(ctx); const it = itemOf(db, c, Number(ctx.params.product));
    if (!it) throw notFound('Article introuvable');
    const kind = oneOf(ctx.body.kind || 'text', ['text', 'call', 'whatsapp'], 'kind');
    const body = str(ctx.body.body, 1500);
    if (kind === 'text' && !body) throw bad('body', 'Écrivez votre message');
    const res = db.run('INSERT INTO shop_web_chat (company_id, partner_id, product_id, sender, kind, body, created_at) VALUES (?,?,?,?,?,?,?)', c, u.id, it.id, 'customer', kind, body, now());
    const title = kind === 'call' ? `Appel de ${u.name || u.phone} pour ${it.name}` : kind === 'whatsapp' ? `${u.name || u.phone} vous écrit sur WhatsApp pour ${it.name}` : `Message de ${u.name || u.phone} sur ${it.name}`;
    raiseAlert(db, bus, c, { kind: 'web_chat', level: kind === 'call' ? 'warning' : 'info', title, body: body ? body.slice(0, 140) : u.phone, entity: 'web_chat', entity_id: Number(res.lastInsertRowid) });
    changed(c, u.id, it.id);
    return ctx.json(pub(db.get('SELECT * FROM shop_web_chat WHERE id = ?', res.lastInsertRowid)), 201);
  });

  // A visitor who is not signed in taps "Call": the shop still learns which article the call is about.
  r.post('/api/store/call/:product', (ctx) => {
    const { c } = shopId(ctx); const it = itemOf(db, c, Number(ctx.params.product)); if (!it) throw notFound('Article introuvable');
    const u = storeCustomer(db, ctx, c);
    if (u) db.run("INSERT INTO shop_web_chat (company_id, partner_id, product_id, sender, kind, body, created_at) VALUES (?,?,?,'customer','call','',?)", c, u.id, it.id, now());
    raiseAlert(db, bus, c, { kind: 'web_chat', level: 'warning', title: `Appel ${u ? `de ${u.name || u.phone}` : 'd\'un visiteur'} pour ${it.name}`, body: u ? u.phone : 'Le client appelle depuis la fiche de l\'article', entity: 'web_call', entity_id: it.id });
    if (u) changed(c, u.id, it.id);
    return { ok: true };
  });

  // ---------------- Shop side ----------------
  r.get('/api/shop/web/chats', requirePerm('pos', 'sales', 'read'), (ctx) => {
    const c = cid(ctx);
    const rows = db.all(`SELECT m.partner_id, m.product_id, MAX(m.id) last_id, SUM(m.sender = 'customer' AND m.read_at IS NULL) unread FROM shop_web_chat m
      WHERE m.company_id = ? GROUP BY m.partner_id, m.product_id ORDER BY last_id DESC LIMIT 300`, c);
    return rows.map((x) => { const it = itemOf(db, c, x.product_id); const p = db.get('SELECT name, phone FROM partners WHERE id = ?', x.partner_id); const last = db.get('SELECT * FROM shop_web_chat WHERE id = ?', x.last_id);
      return { partner_id: x.partner_id, product_id: x.product_id, customer: p?.name || '', phone: p?.phone || '', item: it?.name || '', photo: pic(it), price: it?.price || 0, unread: x.unread, last: pub(last) }; });
  });
  r.get('/api/shop/web/chats/unread', requirePerm('pos', 'sales', 'read'), (ctx) => ({ n: db.get("SELECT COUNT(DISTINCT partner_id || '-' || product_id) n FROM shop_web_chat WHERE company_id = ? AND sender = 'customer' AND read_at IS NULL", cid(ctx)).n }));
  r.get('/api/shop/web/chats/:partner/:product', requirePerm('pos', 'sales', 'read'), (ctx) => {
    const c = cid(ctx); const pa = Number(ctx.params.partner); const pr = Number(ctx.params.product);
    const p = db.get('SELECT id, name, phone FROM partners WHERE id = ? AND company_id = ?', pa, c); if (!p) throw notFound('Client introuvable');
    const it = itemOf(db, c, pr); if (!it) throw notFound('Article introuvable');
    db.run("UPDATE shop_web_chat SET read_at = ? WHERE company_id = ? AND partner_id = ? AND product_id = ? AND sender = 'customer' AND read_at IS NULL", now(), c, pa, pr);
    const stock = db.get('SELECT COALESCE(SUM(qty), 0) q FROM shop_stock WHERE product_id = ?', pr).q;
    return { customer: p, item: { id: it.id, name: it.name, price: it.price, photo: pic(it), stock },
      messages: db.all('SELECT * FROM shop_web_chat WHERE company_id = ? AND partner_id = ? AND product_id = ? ORDER BY id', c, pa, pr).map(pub) };
  });
  r.post('/api/shop/web/chats/:partner/:product', requirePerm('pos', 'sales'), (ctx) => {
    const c = cid(ctx); const pa = Number(ctx.params.partner); const pr = Number(ctx.params.product);
    if (!db.get('SELECT id FROM partners WHERE id = ? AND company_id = ?', pa, c) || !itemOf(db, c, pr)) throw notFound('Conversation introuvable');
    const body = str(ctx.body.body, 1500); if (!body) throw bad('body', 'Écrivez votre réponse');
    const res = db.run("INSERT INTO shop_web_chat (company_id, partner_id, product_id, sender, kind, body, user_id, created_at) VALUES (?,?,?,'shop','text',?,?,?)", c, pa, pr, body, ctx.user.id, now());
    changed(c, pa, pr);
    return ctx.json(pub(db.get('SELECT * FROM shop_web_chat WHERE id = ?', res.lastInsertRowid)), 201);
  });
}
