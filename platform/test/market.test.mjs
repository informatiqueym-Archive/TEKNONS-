import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp, signup } from './helpers.mjs';

const ok = (r, code = 200) => { assert.equal(r.status, code, JSON.stringify(r.data)); return r.data; };

test('store accounts, offers, promo codes and reviews', async () => {
  const { api, base, close } = await startApp({ MODULES: 'shop' });
  try {
    await signup(api);
    const store = ok(await api.get('/api/shop/meta')).stores[0].id;
    const item = ok(await api.post('/api/shop/items', { name: 'HP LaserJet Pro M404', retail_price: 100000, purchase_price: 70000, generate_barcode: true }), 201);
    ok(await api.post('/api/shop/stock/adjust', { store_id: store, product_id: item.id, kind: 'receipt', qty: 5, unit_cost: 70000 }));
    ok(await api.put(`/api/shop/web/items/${item.id}`, { published: true, condition: 'reconditionne', grade: 'tres_bon' }));
    let token = '';
    const pub = async (m, p, b) => { const r = await fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Store-Token': token } : {}) }, body: b ? JSON.stringify(b) : undefined }); return { status: r.status, data: await r.json() }; };
    // sign in with phone + code (the demo returns the code)
    assert.equal((await pub('POST', `/api/store/items/${item.id}/reviews`, { kind: 'question', body: 'Toner inclus ?' })).status, 403);
    const s1 = ok(await pub('POST', '/api/store/auth/start', { phone: '677001122' }));
    assert.match(s1.demo_code, /^\d{6}$/);
    assert.equal((await pub('POST', '/api/store/auth/verify', { phone: '677001122', code: '000000' === s1.demo_code ? '111111' : '000000' })).status, 400);
    token = ok(await pub('POST', '/api/store/auth/verify', { phone: '677001122', code: s1.demo_code, name: 'Alain Ndzi' })).token;
    ok(await pub('POST', `/api/store/favorites/${item.id}`, {}));
    assert.deepEqual(ok(await pub('GET', '/api/store/info')).me.favorites, [item.id]);
    // a review needs a purchase; a question and an offer do not
    assert.equal((await pub('POST', `/api/store/items/${item.id}/reviews`, { kind: 'review', rating: 5 })).status, 403);
    ok(await pub('POST', `/api/store/items/${item.id}/reviews`, { kind: 'question', body: 'Toner inclus ?' }), 201);
    assert.equal((await pub('POST', `/api/store/items/${item.id}/reviews`, { kind: 'offer', offer_price: 120000 })).status, 400);
    const off = ok(await pub('POST', `/api/store/items/${item.id}/reviews`, { kind: 'offer', offer_price: 85000, body: 'Je paie aujourd\'hui' }), 201);
    const list = ok(await api.get('/api/shop/web/reviews?kind=offer_pending'));
    assert.equal(list.rows.length, 1);
    ok(await api.post(`/api/shop/web/reviews/${off.id}`, { offer_status: 'accepted', reply: 'D\'accord pour 85 000' }));
    assert.equal(ok(await pub('GET', `/api/store/items/${item.id}`)).price, 85000);
    // promo code on top of the offer, one delivery price
    ok(await api.post('/api/shop/web/codes', { code: 'noel5', kind: 'percent', value: 5 }), 201);
    const chk = ok(await pub('POST', '/api/store/promo-check', { code: 'NOEL5', subtotal: 185000 }));
    assert.equal(chk.amount, 9250);
    const far = await pub('POST', '/api/store/orders', { name: 'Alain Ndzi', phone: '677001122', delivery: 'other', city: 'Yaoundé', area: 'Bastos', payment_method: 'cod', lines: [{ product_id: item.id, qty: 1 }] });
    assert.equal(far.status, 400);
    const order = ok(await pub('POST', '/api/store/orders', { name: 'Alain Ndzi', phone: '677001122', delivery: 'city', area: 'Bonamoussadi', payment_method: 'cod', promo_code: 'noel5', lines: [{ product_id: item.id, qty: 2 }] }), 201);
    assert.equal(order.subtotal, 185000); assert.equal(order.discount, 9250); assert.equal(order.delivery_fee, 1500); assert.equal(order.total, 185000 - 9250 + 1500);
    assert.equal(ok(await pub('GET', `/api/store/items/${item.id}`)).price, 100000); // the offer is used once
    const id = ok(await api.get('/api/shop/web/orders?status=open')).rows[0].id;
    for (const s of ['confirmed', 'shipped']) ok(await api.post(`/api/shop/web/orders/${id}/status`, { status: s }));
    ok(await api.post(`/api/shop/web/orders/${id}/status`, { status: 'delivered', payment_method: 'cash' }));
    const sale = ok(await api.get(`/api/shop/sales/${ok(await api.get(`/api/shop/web/orders/${id}`)).sale_id}`));
    assert.equal(sale.total, 185000 - 9250);
    // after delivery the buyer can rate
    ok(await pub('POST', `/api/store/items/${item.id}/reviews`, { kind: 'review', rating: 4, body: 'Imprime vite, très bon état' }), 201);
    const it = ok(await pub('GET', `/api/store/items/${item.id}`));
    assert.equal(it.rating, 4); assert.equal(it.reviews, 1);
    const me = ok(await pub('GET', '/api/store/me'));
    assert.equal(me.orders.length, 1); assert.equal(me.offers[0].offer_status, 'used');
  } finally { await close(); }
});
