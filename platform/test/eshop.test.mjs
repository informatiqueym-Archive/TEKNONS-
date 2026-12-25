import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp, signup } from './helpers.mjs';

const ok = (r, code = 200) => { assert.equal(r.status, code, JSON.stringify(r.data)); return r.data; };

test('online store: order reserves stock, Mobile Money, delivery becomes a till sale', async () => {
  const { api, base, close } = await startApp({ MODULES: 'shop' });
  try {
    await signup(api);
    const meta = ok(await api.get('/api/shop/meta'));
    const store = meta.stores[0].id;
    const item = ok(await api.post('/api/shop/items', { name: 'iPhone 12 64 Go', retail_price: 200000, purchase_price: 150000, generate_barcode: true }), 201);
    ok(await api.post('/api/shop/stock/adjust', { store_id: store, product_id: item.id, kind: 'receipt', qty: 1, unit_cost: 150000 }));
    // not published yet: invisible to customers
    const pub = async (m, p, b) => { const r = await fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); return { status: r.status, data: await r.json() }; };
    assert.equal(ok(await pub('GET', '/api/store/info')).items.length, 0);
    ok(await api.put(`/api/shop/web/items/${item.id}`, { published: true, condition: 'tres_bon', origin: 'USA', warranty_months: 3, specs: [['Batterie', '88 %']] }));
    const info = ok(await pub('GET', '/api/store/info'));
    assert.equal(info.items[0].available, 1);
    const order = ok(await pub('POST', '/api/store/orders', { name: 'Client Test', phone: '677112233', delivery: 'city', address: 'Akwa', payment_method: 'mtn_momo', lines: [{ product_id: item.id, qty: 1 }] }), 201);
    assert.equal(order.total, 200000 + 1500);
    // the only unit is reserved: a second order is refused, and the till sees no stock
    assert.equal((await pub('POST', '/api/store/orders', { name: 'Autre', phone: '699112233', delivery: 'pickup', payment_method: 'cod', lines: [{ product_id: item.id, qty: 1 }] })).status, 409);
    const cat = ok(await api.get(`/api/shop/catalog?store_id=${store}`));
    assert.equal(cat.items.find((i) => i.product_id === item.id).qty, 0);
    // Mobile Money prompt (simulation confirms after 5 s)
    assert.equal(ok(await pub('POST', `/api/store/orders/${order.token}/pay`, {})).payment_status, 'pending');
    await new Promise((r) => setTimeout(r, 5200));
    assert.equal(ok(await pub('GET', `/api/store/orders/${order.token}/pay`)).payment_status, 'paid');
    const list = ok(await api.get('/api/shop/web/orders?status=open'));
    const id = list.rows[0].id;
    for (const s of ['confirmed', 'shipped', 'delivered']) ok(await api.post(`/api/shop/web/orders/${id}/status`, { status: s }));
    const done = ok(await api.get(`/api/shop/web/orders/${id}`));
    assert.equal(done.status, 'delivered');
    assert.ok(done.sale_id);
    const sale = ok(await api.get(`/api/shop/sales/${done.sale_id}`));
    assert.equal(sale.total, 200000);
    assert.equal(sale.payments[0].method, 'mtn_momo');
    assert.equal(ok(await pub('GET', '/api/store/info')).items[0].available, 0);
  } finally { await close(); }
});
