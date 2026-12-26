import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp, signup } from './helpers.mjs';

const ok = (r, code = 200) => { assert.equal(r.status, code, JSON.stringify(r.data)); return r.data; };

test('online store chat: a conversation per customer and article, calls are noted', async () => {
  const { api, base, close } = await startApp({ MODULES: 'shop' });
  try {
    await signup(api);
    const item = ok(await api.post('/api/shop/items', { name: 'iPhone 11', retail_price: 150000, generate_barcode: true }), 201);
    ok(await api.put(`/api/shop/web/items/${item.id}`, { published: true, condition: 'occasion' }));
    let token = null;
    const pub = async (m, p, b) => { const r = await fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Store-Token': token } : {}) }, body: b ? JSON.stringify(b) : undefined }); return { status: r.status, data: await r.json() }; };
    // a visitor who is not signed in can still tap "Call": the shop learns the article
    ok(await pub('POST', `/api/store/call/${item.id}`, {}));
    assert.equal((await pub('POST', `/api/store/chat/${item.id}`, { body: 'Bonjour' })).status, 403);
    const s1 = ok(await pub('POST', '/api/store/auth/start', { phone: '677001122' }));
    token = ok(await pub('POST', '/api/store/auth/verify', { phone: '677001122', code: s1.demo_code, name: 'Alain Ndzi' })).token;
    assert.equal((await pub('POST', `/api/store/chat/${item.id}`, { body: '' })).status, 400);
    ok(await pub('POST', `/api/store/chat/${item.id}`, { body: 'Il est toujours disponible ?' }), 201);
    ok(await pub('POST', `/api/store/call/${item.id}`, {}));
    assert.equal(ok(await api.get('/api/shop/web/chats/unread')).n, 1);
    const list = ok(await api.get('/api/shop/web/chats'));
    assert.equal(list.length, 1); assert.equal(list[0].item, 'iPhone 11'); assert.equal(list[0].customer, 'Alain Ndzi'); assert.equal(list[0].last.kind, 'call');
    const conv = ok(await api.get(`/api/shop/web/chats/${list[0].partner_id}/${item.id}`));
    assert.equal(conv.messages.length, 2); assert.equal(conv.item.name, 'iPhone 11');
    assert.equal(ok(await api.get('/api/shop/web/chats/unread')).n, 0);
    ok(await api.post(`/api/shop/web/chats/${list[0].partner_id}/${item.id}`, { body: 'Oui, passez quand vous voulez.' }), 201);
    const mine = ok(await pub('GET', `/api/store/chat/${item.id}`));
    assert.equal(mine.at(-1).sender, 'shop'); assert.equal(mine[0].read, true);
    assert.equal(ok(await pub('GET', '/api/store/chat'))[0].unread, 0);
    // internet voice call: the server passes the offer and the answer, and notes the call in the chat
    const offer = { type: 'offer', sdp: 'v=0 fake' };
    assert.ok(ok(await pub('GET', '/api/store/ice')).iceServers.length >= 1);
    const callId = ok(await pub('POST', '/api/store/calls', { product_id: item.id, offer }), 201).id;
    const ringing = ok(await api.get('/api/shop/web/calls/ringing'));
    assert.equal(ringing[0].item, 'iPhone 11'); assert.deepEqual(ringing[0].offer, offer);
    ok(await api.post(`/api/shop/web/calls/${callId}/answer`, { answer: { type: 'answer', sdp: 'v=0 ans' } }));
    assert.equal((await api.post(`/api/shop/web/calls/${callId}/answer`, { answer: { type: 'answer', sdp: 'x' } })).status, 400);
    const st = ok(await pub('GET', `/api/store/calls/${callId}`)); assert.equal(st.status, 'active'); assert.equal(st.answer.sdp, 'v=0 ans');
    ok(await pub('POST', `/api/store/calls/${callId}/end`, {}));
    assert.equal(ok(await api.get(`/api/shop/web/calls/${callId}`)).status, 'ended');
    assert.match(ok(await pub('GET', `/api/store/chat/${item.id}`)).at(-1).body, /^ok:\d+$/);
    const c2 = ok(await pub('POST', '/api/store/calls', { product_id: item.id, offer }), 201).id;
    ok(await api.post(`/api/shop/web/calls/${c2}/end`, { decline: true }));
    assert.equal(ok(await pub('GET', `/api/store/calls/${c2}`)).status, 'declined');
    const alerts = ok(await api.get('/api/alerts'));
    assert.ok(JSON.stringify(alerts).includes('visiteur'));
  } finally { await close(); }
});
