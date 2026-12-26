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
  // Voice calls over the internet (WebRTC): the server only passes the two
  // connection descriptions; the voice goes directly between the phones (or
  // through the TURN relay configured at installation).
  db.migrate('shop-web-call-001', `
    CREATE TABLE shop_web_calls (
      id INTEGER PRIMARY KEY, company_id INTEGER NOT NULL, partner_id INTEGER NOT NULL, product_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'ringing' CHECK (status IN ('ringing','active','ended','missed','declined')),
      offer TEXT NOT NULL, answer TEXT, user_id INTEGER,
      created_at TEXT NOT NULL, answered_at TEXT, ended_at TEXT
    );
    CREATE INDEX shop_web_calls_c ON shop_web_calls(company_id, status);
  `);
}

const RING_MS = 45_000;
/** STUN finds the public address; TURN relays the voice when the mobile network blocks direct links. */
export function iceServers() {
  const list = [{ urls: (process.env.STUN_URLS || 'stun:stun.l.google.com:19302,stun:global.stun.twilio.com:3478').split(',') }];
  if (process.env.TURN_URL) list.push({ urls: process.env.TURN_URL.split(','), username: process.env.TURN_USER || '', credential: process.env.TURN_PASS || '' });
  return list;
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

  // ---------------- Internet voice calls ----------------
  const expire = (c) => {
    const old = new Date(Date.now() - RING_MS).toISOString();
    for (const x of db.all("SELECT id, partner_id, product_id FROM shop_web_calls WHERE company_id = ? AND status = 'ringing' AND created_at < ?", c, old)) {
      db.run("UPDATE shop_web_calls SET status = 'missed', ended_at = ? WHERE id = ?", now(), x.id);
      db.run("INSERT INTO shop_web_chat (company_id, partner_id, product_id, sender, kind, body, created_at) VALUES (?,?,?,'customer','call','missed',?)", c, x.partner_id, x.product_id, now());
      const it = itemOf(db, c, x.product_id); const p = db.get('SELECT name, phone FROM partners WHERE id = ?', x.partner_id);
      raiseAlert(db, bus, c, { kind: 'web_chat', level: 'warning', title: `Appel manqué de ${p?.name || p?.phone} pour ${it?.name || ''}`, body: 'Rappelez le client depuis Discussions clients', entity: 'web_call', entity_id: x.id });
      changed(c, x.partner_id, x.product_id);
    }
  };
  const callOut = (x) => ({ id: x.id, status: x.status, answer: x.answer ? JSON.parse(x.answer) : null, created_at: x.created_at, answered_at: x.answered_at });
  const endCall = (c, x, status) => {
    if (['ended', 'missed', 'declined'].includes(x.status)) return;
    const st = status || (x.status === 'active' ? 'ended' : 'missed');
    db.run('UPDATE shop_web_calls SET status = ?, ended_at = ? WHERE id = ?', st, now(), x.id);
    const secs = x.answered_at ? Math.round((Date.now() - Date.parse(x.answered_at)) / 1000) : 0;
    db.run("INSERT INTO shop_web_chat (company_id, partner_id, product_id, sender, kind, body, created_at) VALUES (?,?,?,'customer','call',?,?)", c, x.partner_id, x.product_id, st === 'ended' ? `ok:${secs}` : st, now());
    changed(c, x.partner_id, x.product_id);
  };
  const sdp = (v) => { if (!v || typeof v !== 'object' || !['offer', 'answer'].includes(v.type) || typeof v.sdp !== 'string' || v.sdp.length > 20000) throw bad('sdp', 'Appel impossible'); return JSON.stringify({ type: v.type, sdp: v.sdp }); };
  r.get('/api/store/ice', () => ({ iceServers: iceServers() }));
  r.post('/api/store/calls', (ctx) => {
    const { c, u } = me(ctx); const it = itemOf(db, c, Number(ctx.body.product_id)); if (!it) throw notFound('Article introuvable');
    expire(c);
    db.run("UPDATE shop_web_calls SET status = 'ended', ended_at = ? WHERE company_id = ? AND partner_id = ? AND status IN ('ringing','active')", now(), c, u.id);
    const res = db.run('INSERT INTO shop_web_calls (company_id, partner_id, product_id, offer, created_at) VALUES (?,?,?,?,?)', c, u.id, it.id, sdp(ctx.body.offer), now());
    raiseAlert(db, bus, c, { kind: 'web_call', level: 'warning', title: `Appel de ${u.name || u.phone} pour ${it.name}`, body: 'Appel internet depuis la boutique en ligne', entity: 'web_call_in', entity_id: Number(res.lastInsertRowid) });
    bus.emit(c, 'change', { entity: 'web_call', id: Number(res.lastInsertRowid) });
    return ctx.json({ id: Number(res.lastInsertRowid), status: 'ringing' }, 201);
  });
  r.get('/api/store/calls/:id', (ctx) => {
    const { c, u } = me(ctx); expire(c);
    const x = db.get('SELECT * FROM shop_web_calls WHERE id = ? AND company_id = ? AND partner_id = ?', Number(ctx.params.id), c, u.id); if (!x) throw notFound('Appel introuvable');
    return callOut(x);
  });
  r.post('/api/store/calls/:id/end', (ctx) => {
    const { c, u } = me(ctx);
    const x = db.get('SELECT * FROM shop_web_calls WHERE id = ? AND company_id = ? AND partner_id = ?', Number(ctx.params.id), c, u.id); if (!x) throw notFound('Appel introuvable');
    endCall(c, x); return { ok: true };
  });
  r.get('/api/shop/web/ice', requirePerm('pos', 'sales', 'read'), () => ({ iceServers: iceServers() }));
  r.get('/api/shop/web/calls/ringing', requirePerm('pos', 'sales', 'read'), (ctx) => {
    const c = cid(ctx); expire(c);
    return db.all("SELECT * FROM shop_web_calls WHERE company_id = ? AND status = 'ringing' ORDER BY id DESC LIMIT 3", c).map((x) => {
      const it = itemOf(db, c, x.product_id); const p = db.get('SELECT name, phone FROM partners WHERE id = ?', x.partner_id);
      return { id: x.id, partner_id: x.partner_id, product_id: x.product_id, customer: p?.name || '', phone: p?.phone || '', item: it?.name || '', price: it?.price || 0, photo: pic(it), offer: JSON.parse(x.offer), created_at: x.created_at };
    });
  });
  r.get('/api/shop/web/calls/:id', requirePerm('pos', 'sales', 'read'), (ctx) => {
    const c = cid(ctx); const x = db.get('SELECT * FROM shop_web_calls WHERE id = ? AND company_id = ?', Number(ctx.params.id), c); if (!x) throw notFound('Appel introuvable');
    return callOut(x);
  });
  r.post('/api/shop/web/calls/:id/answer', requirePerm('pos', 'sales'), (ctx) => {
    const c = cid(ctx); const x = db.get('SELECT * FROM shop_web_calls WHERE id = ? AND company_id = ?', Number(ctx.params.id), c); if (!x) throw notFound('Appel introuvable');
    if (x.status !== 'ringing') throw bad('status', x.status === 'active' ? 'Un collègue a déjà répondu' : 'Le client a raccroché');
    db.run("UPDATE shop_web_calls SET status = 'active', answer = ?, user_id = ?, answered_at = ? WHERE id = ?", sdp(ctx.body.answer), ctx.user.id, now(), x.id);
    return { ok: true };
  });
  r.post('/api/shop/web/calls/:id/end', requirePerm('pos', 'sales'), (ctx) => {
    const c = cid(ctx); const x = db.get('SELECT * FROM shop_web_calls WHERE id = ? AND company_id = ?', Number(ctx.params.id), c); if (!x) throw notFound('Appel introuvable');
    endCall(c, x, ctx.body.decline && x.status === 'ringing' ? 'declined' : undefined); return { ok: true };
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
