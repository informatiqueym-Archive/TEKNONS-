// Back office of the online store: orders to prepare and deliver, which
// articles are online (photos, condition, origin, warranty, specs), and settings.
import { api } from './api.js';
import { state, L, esc, money, num, dt, qs, icon, can, canAny, table, field, dialog, toast, showError, confirmDlg } from './ui.js';
import { resetCatalog } from './pos.js';

export const routes = [];
const R = (path, fn, live = false) => routes.push([path, fn, live]);

const ST = {
  new: ['warn', 'Nouvelle', 'New'], confirmed: ['info', 'Confirmée', 'Confirmed'], shipped: ['info', 'En livraison', 'Out for delivery'],
  delivered: ['ok', 'Livrée', 'Delivered'], cancelled: ['', 'Annulée', 'Cancelled'],
};
const PAY = { mtn_momo: 'MTN MoMo', orange_money: 'Orange Money', cod: 'À la livraison' };
const PST = { unpaid: ['', 'À encaisser'], pending: ['info', 'Paiement en cours'], paid: ['ok', 'Payée'], failed: ['bad', 'Paiement échoué'] };
const DELIV = { pickup: 'Retrait en boutique', city: 'Livraison en ville', other: 'Autre ville' };
const COND = { neuf: 'Neuf (scellé)', comme_neuf: 'Comme neuf', tres_bon: 'Très bon état', bon: 'Bon état', correct: 'État correct' };
const pillS = (s) => `<span class="pill ${ST[s]?.[0] || ''}">${esc(L(ST[s]?.[1] || s, ST[s]?.[2]))}</span>`;
const pillP = (o) => `<span class="pill ${PST[o.payment_status]?.[0] || ''}">${esc(PST[o.payment_status]?.[1] || o.payment_status)}</span>`;
const when = (iso) => new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const wa = (phone) => String(phone || '').replace(/\D/g, '').replace(/^(6\d{8})$/, '237$1');

export function nav(item) {
  return `<h6>${L('Boutique en ligne', 'Online store')}</h6>
  ${item('/web/orders', 'truck', 'Commandes en ligne', 'Online orders', canAny('pos', 'sales', 'read'))}
  ${item('/web/items', 'tag', 'Articles en ligne', 'Online products', canAny('stock', 'settings', 'read'))}
  ${item('/web/settings', 'gear', 'Réglages de la boutique', 'Store settings', can('settings'))}
  <a href="#boutique" target="_self">${icon('eye')}<span>${L('Voir la boutique', 'View the store')}</span></a>`;
}

/** Banner for the dashboard: online orders waiting for the team. */
export async function dashBanner() {
  try {
    const { counts } = await api.get('/api/shop/web/orders?status=open');
    const n = (counts.new || 0) + (counts.confirmed || 0) + (counts.shipped || 0);
    if (!n) return '';
    return `<a class="card" href="#/web/orders?status=open" style="display:flex;gap:12px;align-items:center;margin-bottom:16px;border-color:var(--blue);background:var(--blue-l);color:inherit;text-decoration:none">
      <span style="color:var(--blue-d)">${icon('truck')}</span><span style="flex:1"><b>${n} ${L('commande(s) en ligne à traiter', 'online order(s) to handle')}</b>
      <span class="muted"> · ${counts.new || 0} ${L('nouvelle(s)', 'new')}, ${counts.confirmed || 0} ${L('à préparer', 'to prepare')}, ${counts.shipped || 0} ${L('en livraison', 'out for delivery')}</span></span><span class="btn sm primary">${L('Voir', 'Open')}</span></a>`;
  } catch { return ''; }
}

// ---------------- Orders ----------------
R('/web/orders', async (ctx) => {
  ctx.title(L('Commandes en ligne', 'Online orders'));
  ctx.actions(`<a class="btn" href="#boutique">${icon('eye')}<span class="hide-m">${L('Voir la boutique', 'View store')}</span></a>`);
  const status = ctx.query.status ?? 'open';
  const { rows, counts } = await api.get(`/api/shop/web/orders${qs({ status })}`);
  const open = (counts.new || 0) + (counts.confirmed || 0) + (counts.shipped || 0);
  const tabs = [['open', L('À traiter', 'To handle'), open], ['new', 'Nouvelles', counts.new], ['confirmed', 'Confirmées', counts.confirmed], ['shipped', 'En livraison', counts.shipped], ['delivered', 'Livrées', counts.delivered], ['cancelled', 'Annulées', counts.cancelled], ['', 'Toutes']];
  ctx.el.innerHTML = `<div class="filters"><div class="tabs">${tabs.map(([k, l, n]) => `<a href="#/web/orders${qs({ status: k || 'all' })}" class="${(status === 'all' ? '' : status) === k ? 'on' : ''}">${esc(l)}${n ? ` (${n})` : ''}</a>`).join('')}</div></div>
  ${table({ rows, href: (o) => `/web/order/${o.id}`, columns: [
    { label: 'N°', render: (o) => `<span class="mono">${esc(o.number)}</span><div class="muted sm">${when(o.created_at)}</div>` },
    { label: L('Client et articles', 'Customer & items'), render: (o) => `<b>${esc(o.name)}</b> <span class="muted sm">${esc(o.phone)}</span><div class="muted sm">${esc(o.items || '')}</div>` },
    { label: L('Livraison', 'Delivery'), hideM: true, render: (o) => `${esc(DELIV[o.delivery])}<div class="muted sm">${esc(o.delivery === 'pickup' ? '' : o.city)}</div>` },
    { label: 'Total', cls: 'r num', render: (o) => `<b>${money(o.total)}</b><div class="muted sm">${esc(PAY[o.payment_method])}</div>` },
    { label: L('Paiement', 'Payment'), hideM: true, render: pillP }, { label: L('Statut', 'Status'), render: (o) => pillS(o.status) }],
  empty: `<b>${L('Aucune commande ici', 'No orders here')}</b>${L('Les commandes passées sur la boutique en ligne arrivent ici, avec une alerte.', 'Orders placed on the online store arrive here, with an alert.')}` })}`;
}, true);

R('/web/order/:id', async (ctx) => {
  const o = await api.get(`/api/shop/web/orders/${ctx.params.id}`);
  ctx.title(`${L('Commande', 'Order')} ${o.number}`);
  const phone = wa(o.phone);
  const msg = {
    new: `Bonjour ${o.name}, ${state.me.company.name} a bien reçu votre commande ${o.number} (${money(o.total)}). Nous vous rappelons pour confirmer.`,
    confirmed: `Bonjour ${o.name}, votre commande ${o.number} est confirmée et en préparation.`,
    shipped: o.delivery === 'pickup' ? `Bonjour ${o.name}, votre commande ${o.number} est prête. Vous pouvez passer la récupérer en boutique.` : `Bonjour ${o.name}, votre commande ${o.number} est en route. Le livreur vous appelle à l'arrivée.`,
    delivered: `Merci ${o.name} pour votre achat chez ${state.me.company.name} ! Gardez votre ticket pour la garantie.`,
    cancelled: `Bonjour ${o.name}, votre commande ${o.number} a été annulée.`,
  }[o.status];
  const next = { new: [['confirmed', L('Confirmer la commande', 'Confirm order'), 'primary']], confirmed: [['shipped', o.delivery === 'pickup' ? L('Prête au retrait', 'Ready for pickup') : L('Remise au livreur', 'Out for delivery'), 'primary']],
    shipped: [['delivered', o.payment_status === 'paid' ? L('Livrée', 'Delivered') : L('Livrée et encaissée', 'Delivered and paid'), 'primary']] }[o.status] || [];
  const canCancel = ['new', 'confirmed', 'shipped'].includes(o.status);
  ctx.actions(`${phone ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent(msg || '')}">WhatsApp</a>` : ''}<a class="btn hide-m" href="#boutique/commande/${encodeURIComponent(o.token)}">${icon('eye')}${L('Vue client', 'Customer view')}</a>`);
  const steps = ['new', 'confirmed', 'shipped', 'delivered']; const idx = steps.indexOf(o.status);
  ctx.el.innerHTML = `<div class="card"><div class="doc-head"><div><div class="muted">${esc(DELIV[o.delivery])} · ${when(o.created_at)}</div><h2 style="margin:2px 0">${esc(o.name)}</h2>
      <div><a href="tel:+${phone}">${esc(o.phone)}</a>${o.email ? ` · ${esc(o.email)}` : ''}</div>${o.delivery !== 'pickup' ? `<div class="muted">${esc(o.address)}, ${esc(o.city)}</div>` : ''}${o.note ? `<p style="margin:8px 0 0">« ${esc(o.note)} »</p>` : ''}</div>
      <div class="r"><div class="doc-amount">${money(o.total)}</div><div class="muted">${esc(PAY[o.payment_method])}</div><div style="margin-top:6px">${pillS(o.status)} ${pillP(o)}</div>
      ${o.momo_tx ? `<div class="muted sm">Transaction ${esc(o.momo_tx)}</div>` : ''}${o.sale_id ? `<div style="margin-top:6px"><a href="#/pos/sale/${o.sale_id}">${L('Ticket', 'Receipt')} ${esc(o.sale_number || '')}</a></div>` : ''}</div></div>
    ${o.status !== 'cancelled' ? `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:14px">${steps.map((s, i) => `<div style="text-align:center;font-size:13px;font-weight:600;color:${i <= idx ? 'var(--ink)' : 'var(--muted)'}"><div style="height:6px;border-radius:99px;margin-bottom:6px;background:${i <= idx ? 'var(--blue)' : 'var(--line)'}"></div>${esc(s === 'shipped' && o.delivery === 'pickup' ? 'Prête' : ST[s][1])}</div>`).join('')}</div>` : ''}
    ${next.length || canCancel ? `<div class="row" style="justify-content:flex-end;margin-top:14px;flex-wrap:wrap">${canCancel ? `<button class="btn danger" id="cancel">${L('Annuler', 'Cancel')}</button>` : ''}${next.map(([s, l, c]) => `<button class="btn ${c}" data-to="${s}">${esc(l)}</button>`).join('')}</div>` : ''}</div>
  <h3 style="margin:18px 0 10px">${L('Articles', 'Items')}</h3>
  ${table({ rows: o.lines, columns: [{ label: L('Article', 'Product'), render: (l) => `<div class="row" style="flex-wrap:nowrap">${l.photo ? `<img src="${esc(l.photo)}" alt="" style="width:48px;height:48px;border-radius:8px;object-fit:cover">` : ''}<a href="#/web/item/${l.product_id}"><b>${esc(l.description)}</b></a></div>` },
    { label: L('Qté', 'Qty'), cls: 'r num', render: (l) => num(l.qty) }, { label: L('Stock boutique', 'Shop stock'), cls: 'r num', hideM: true, render: (l) => num(l.stock) }, { label: L('Prix', 'Price'), cls: 'r num', render: (l) => money(l.unit_price) }, { label: 'Total', cls: 'r num', render: (l) => money(l.total) }],
  foot: `<tr><td colspan="2">${L('Livraison', 'Delivery')}</td><td class="hide-m"></td><td></td><td class="r num">${o.delivery_fee ? money(o.delivery_fee) : L('Gratuit', 'Free')}</td></tr><tr><td colspan="2"><b>Total</b></td><td class="hide-m"></td><td></td><td class="r num"><b>${money(o.total)}</b></td></tr>` })}
  <p class="muted sm" style="margin-top:10px">${o.status === 'delivered' ? L('La vente est enregistrée sur la caisse « Boutique en ligne » : stock, points fidélité et comptabilité sont à jour.', 'The sale is recorded on the "Online store" till.')
    : L('Les articles sont réservés : ils ne peuvent pas être vendus en caisse tant que la commande est ouverte. À la livraison, la vente est enregistrée et le stock sort.', 'Items are reserved until delivery; then the sale is recorded and stock goes out.')}</p>`;
  const setStatus = async (to, extra = {}) => { try { await api.post(`/api/shop/web/orders/${o.id}/status`, { status: to, ...extra }); resetCatalog?.(); toast(L('Commande mise à jour', 'Order updated'), 'ok'); ctx.rerender(); } catch (e) { showError(e); } };
  ctx.el.querySelectorAll('[data-to]').forEach((b) => b.addEventListener('click', async () => {
    const to = b.dataset.to;
    if (to === 'delivered' && o.payment_status !== 'paid') {
      const v = await dialog({ title: L('Encaisser la commande', 'Take payment'), submit: L('Livrée et encaissée', 'Delivered and paid'),
        body: `<p style="margin-top:0">${L('Le client paie', 'The customer pays')} <b>${money(o.total)}</b>${o.delivery_fee ? ` (${L('dont livraison', 'incl. delivery')} ${money(o.delivery_fee)})` : ''}.</p><div class="form">${field({ name: 'payment_method', label: L('Moyen de paiement', 'Payment method'), type: 'select', options: [['cash', 'Espèces'], ['mtn_momo', 'MTN MoMo'], ['orange_money', 'Orange Money'], ['card', 'Carte bancaire']] })}</div>` });
      if (v) setStatus(to, { payment_method: v.payment_method });
      return;
    }
    setStatus(to);
  }));
  document.getElementById('cancel')?.addEventListener('click', async () => {
    if (!await confirmDlg(L('Annuler la commande', 'Cancel order'), o.payment_status === 'paid' ? L('Ce client a déjà payé : pensez à le rembourser. Les articles redeviennent disponibles.', 'This customer already paid: remember to refund. Items become available again.') : L('Les articles redeviennent disponibles à la vente.', 'Items become available again.'), L('Annuler la commande', 'Cancel order'), true)) return;
    setStatus('cancelled');
  });
}, true);

// ---------------- Articles online ----------------
R('/web/items', async (ctx) => {
  ctx.title(L('Articles en ligne', 'Online products'));
  ctx.actions(`<a class="btn" href="#boutique">${icon('eye')}<span class="hide-m">${L('Voir la boutique', 'View store')}</span></a><a class="btn primary" href="#/shop/items">${icon('plus')}<span class="hide-m">${L('Nouvel article', 'New product')}</span></a>`);
  const rows = await api.get('/api/shop/web/items');
  const edit = canAny('stock', 'settings');
  const q = (ctx.query.q || '').toLowerCase(); const f = ctx.query.f || '';
  const list = rows.filter((r) => (!q || r.name.toLowerCase().includes(q) || r.brand.toLowerCase().includes(q)) && (f !== 'on' || r.published) && (f !== 'off' || !r.published) && (f !== 'nophoto' || !r.n_photos));
  const nOn = rows.filter((r) => r.published).length;
  ctx.el.innerHTML = `<p class="muted" style="margin-top:0">${nOn} ${L('article(s) en ligne sur', 'online out of')} ${rows.length}. ${L('Le stock affiché aux clients est celui de la boutique, moins les commandes en cours.', 'Customers see shop stock minus open orders.')}</p>
    <div class="filters"><input type="search" class="in" id="q" placeholder="${L('Rechercher', 'Search')}" value="${esc(ctx.query.q || '')}">
    <div class="tabs">${[['', 'Tous'], ['on', 'En ligne'], ['off', 'Hors ligne'], ['nophoto', 'Sans photo']].map(([k, l]) => `<a href="#/web/items${qs({ q: ctx.query.q, f: k })}" class="${f === k ? 'on' : ''}">${l}</a>`).join('')}</div></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px">${list.map((r) => `<div class="card" style="padding:0;overflow:hidden;display:flex;flex-direction:column">
      <a href="#/web/item/${r.id}" style="display:block;aspect-ratio:4/3;background:var(--surface2)">${r.photo ? `<img src="${esc(r.photo)}" alt="" style="width:100%;height:100%;object-fit:cover">` : `<span class="muted" style="display:grid;place-items:center;height:100%">${L('Ajouter des photos', 'Add photos')}</span>`}</a>
      <div style="padding:10px 12px;display:grid;gap:4px;flex:1"><a href="#/web/item/${r.id}"><b>${esc(r.name)}</b></a><div class="muted sm">${esc(COND[r.condition] || '')}${r.origin ? ` · ${esc(r.origin)}` : ''}</div>
      <div class="row between"><b>${money(r.price)}</b><span class="sm ${r.available ? '' : 'muted'}">${L('Dispo', 'Avail.')} ${num(r.available)}${r.reserved ? ` · ${num(r.reserved)} ${L('réservé', 'reserved')}` : ''}</span></div>
      ${edit ? `<label class="check" style="margin-top:4px"><input type="checkbox" data-pub="${r.id}" ${r.published ? 'checked' : ''}> ${L('En ligne', 'Online')}</label>` : ''}</div></div>`).join('') || `<div class="card empty"><b>${L('Aucun article', 'No products')}</b></div>`}</div>`;
  let t; ctx.el.querySelector('#q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { location.hash = `#/web/items${qs({ q: e.target.value, f })}`; }, 400); });
  ctx.el.querySelectorAll('[data-pub]').forEach((c) => c.addEventListener('change', async () => {
    try { await api.put(`/api/shop/web/items/${c.dataset.pub}`, { published: c.checked }); toast(c.checked ? L('Article en ligne', 'Product online') : L('Article retiré de la boutique', 'Product removed from store'), 'ok'); } catch (e) { c.checked = !c.checked; showError(e); }
  }));
});

/** Shrinks a photo from the phone or the computer before saving it. */
function shrink(file, max = 1000) {
  return new Promise((ok, ko) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.8)); };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error(L('Image illisible', 'Unreadable image'))); };
    img.src = url;
  });
}

R('/web/item/:id', async (ctx) => {
  const it = await api.get(`/api/shop/web/items/${ctx.params.id}`);
  ctx.title(it.name);
  const edit = canAny('stock', 'settings');
  let photos = [...it.photos]; let specs = it.specs.length ? it.specs.map((s) => [...s]) : [['', '']];
  ctx.actions(`<a class="btn" href="#/shop/item/${it.id}">${L('Fiche caisse et stock', 'Till & stock card')}</a>${it.published ? `<a class="btn" href="#boutique/a/${it.id}">${icon('eye')}<span class="hide-m">${L('Voir en ligne', 'View online')}</span></a>` : ''}`);
  ctx.el.innerHTML = `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));align-items:start">
    <div class="card"><h3 style="margin-top:0">${L('Photos', 'Photos')}</h3><div id="ph" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px"></div>
      ${edit ? `<label class="btn" style="margin-top:10px">${icon('plus')}${L('Ajouter des photos', 'Add photos')}<input type="file" accept="image/*" multiple id="up" hidden></label><p class="muted sm">${L('La première photo est celle du catalogue. Photographiez l\'appareil réel : face, dos, défauts éventuels.', 'The first photo shows in the catalogue. Shoot the real device.')}</p>` : ''}
      <h3>${L('Caractéristiques', 'Specs')}</h3><div id="sp"></div>${edit ? `<button class="btn sm" id="addsp" type="button">${icon('plus')}${L('Ligne', 'Row')}</button>` : ''}</div>
    <div class="card"><form id="f" class="form f2">
      ${field({ name: 'published', label: L('Visible sur la boutique en ligne', 'Visible on the online store'), type: 'checkbox', value: it.published })}${field({ name: 'featured', label: L('Coup de cœur (en tête de la boutique)', 'Featured'), type: 'checkbox', value: it.featured })}
      ${field({ name: 'brand', label: L('Marque', 'Brand'), value: it.brand })}${field({ name: 'condition', label: L('État', 'Condition'), type: 'select', options: Object.entries(COND), value: it.condition })}
      ${field({ name: 'origin', label: L('Provenance', 'Origin'), value: it.origin, placeholder: 'USA, Europe (Belgique)…' })}${field({ name: 'warranty_months', label: L('Garantie (mois)', 'Warranty (months)'), type: 'number', min: 0, value: it.warranty_months })}
      ${field({ name: 'new_price', label: L('Prix neuf (barré)', 'New price (crossed out)'), type: 'number', min: 0, value: it.new_price || '' })}
      <label class="fld">${L('Prix de vente', 'Price')}<input value="${money(it.price)}" readonly><small>${L('Même prix qu\'en caisse : modifiez-le sur la fiche caisse.', 'Same price as the till.')}</small></label>
      ${field({ name: 'description', label: L('L\'avis du technicien (état réel, défauts, ce qui est inclus)', 'Technician notes'), type: 'textarea', value: it.description, span: true })}
      <div class="row muted sm" style="grid-column:1/-1">${L('Stock boutique', 'Shop stock')} ${num(it.stock)} · ${L('réservé en ligne', 'reserved online')} ${num(it.reserved)} · ${L('disponible', 'available')} <b>${num(it.available)}</b></div>
      ${edit ? `<div style="grid-column:1/-1;text-align:right"><button class="btn primary">${L('Enregistrer', 'Save')}</button></div>` : ''}</form></div></div>`;
  const drawPh = () => { ctx.el.querySelector('#ph').innerHTML = photos.map((p, i) => `<div style="position:relative;aspect-ratio:1;border-radius:10px;overflow:hidden;background:var(--surface2)"><img src="${esc(p)}" alt="" style="width:100%;height:100%;object-fit:cover">
    ${edit ? `<div style="position:absolute;inset:auto 4px 4px 4px;display:flex;gap:4px;justify-content:flex-end">${i ? `<button type="button" class="btn sm" data-first="${i}" title="${L('Mettre en premier', 'Make first')}">★</button>` : ''}<button type="button" class="btn sm danger" data-del="${i}" aria-label="${L('Supprimer', 'Delete')}">${icon('x')}</button></div>` : ''}</div>`).join('') || `<div class="muted">${L('Aucune photo', 'No photo')}</div>`;
    ctx.el.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => { photos.splice(Number(b.dataset.del), 1); drawPh(); }));
    ctx.el.querySelectorAll('[data-first]').forEach((b) => (b.onclick = () => { const [p] = photos.splice(Number(b.dataset.first), 1); photos.unshift(p); drawPh(); })); };
  const drawSp = () => { ctx.el.querySelector('#sp').innerHTML = specs.map(([k, v], i) => `<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><input class="in" data-k="${i}" value="${esc(k)}" placeholder="${L('Batterie', 'Battery')}" style="flex:1" ${edit ? '' : 'readonly'}><input class="in" data-v="${i}" value="${esc(v)}" placeholder="89 %" style="flex:1.4" ${edit ? '' : 'readonly'}>${edit ? `<button type="button" class="btn sm ghost" data-rm="${i}" aria-label="${L('Supprimer', 'Delete')}">${icon('x')}</button>` : ''}</div>`).join('');
    ctx.el.querySelectorAll('[data-k]').forEach((x) => (x.oninput = () => { specs[x.dataset.k][0] = x.value; }));
    ctx.el.querySelectorAll('[data-v]').forEach((x) => (x.oninput = () => { specs[x.dataset.v][1] = x.value; }));
    ctx.el.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { specs.splice(Number(b.dataset.rm), 1); drawSp(); })); };
  drawPh(); drawSp();
  ctx.el.querySelector('#addsp')?.addEventListener('click', () => { specs.push(['', '']); drawSp(); });
  ctx.el.querySelector('#up')?.addEventListener('change', async (e) => {
    for (const file of [...e.target.files].slice(0, 8 - photos.length)) { try { photos.push(await shrink(file)); } catch (err) { showError(err); } }
    e.target.value = ''; drawPh();
  });
  ctx.el.querySelector('#f').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    try {
      await api.put(`/api/shop/web/items/${it.id}`, { published: f.published.checked, featured: f.featured.checked, brand: f.brand.value, condition: f.condition.value, origin: f.origin.value,
        warranty_months: f.warranty_months.value || 0, new_price: f.new_price.value || 0, description: f.description.value, specs: specs.filter(([k]) => k.trim()), photos });
      toast(L('Fiche en ligne enregistrée', 'Saved'), 'ok'); ctx.rerender();
    } catch (err) { showError(err); }
  });
});

// ---------------- Settings ----------------
R('/web/settings', async (ctx) => {
  ctx.title(L('Réglages de la boutique en ligne', 'Online store settings'));
  const s = await api.get('/api/shop/web/settings');
  const stores = state.shop.stores.filter((x) => x.active);
  ctx.el.innerHTML = `<div class="card" style="max-width:820px"><form id="f" class="form f2">
    ${field({ name: 'enabled', label: L('Boutique en ligne ouverte', 'Online store open'), type: 'checkbox', value: s.enabled })}${field({ name: 'cod', label: L('Accepter le paiement à la livraison', 'Accept payment on delivery'), type: 'checkbox', value: s.cod })}
    ${field({ name: 'tagline', label: L('Accroche (en haut de la boutique)', 'Headline'), value: s.tagline, span: true })}
    ${field({ name: 'about', label: L('Présentation (pied de page)', 'About'), type: 'textarea', value: s.about, span: true })}
    ${field({ name: 'store_id', label: L('Stock utilisé pour la vente en ligne', 'Stock location for online sales'), type: 'select', options: stores.map((x) => [x.id, x.name]), value: s.store_id })}
    ${field({ name: 'whatsapp', label: 'WhatsApp', value: s.whatsapp, placeholder: '237 6XX XX XX XX' })}
    ${field({ name: 'pickup_address', label: L('Adresse de retrait', 'Pickup address'), value: s.pickup_address, span: true })}
    ${field({ name: 'hours', label: L('Horaires', 'Opening hours'), value: s.hours })}${field({ name: 'city', label: L('Ville', 'City'), value: s.city })}
    ${field({ name: 'delivery_fee_city', label: L('Livraison en ville (FCFA)', 'City delivery (FCFA)'), type: 'number', min: 0, value: s.delivery_fee_city })}
    ${field({ name: 'delivery_fee_other', label: L('Autre ville (FCFA)', 'Other city (FCFA)'), type: 'number', min: 0, value: s.delivery_fee_other })}
    <div style="grid-column:1/-1" class="row between"><a href="#boutique">${L('Ouvrir la boutique en ligne', 'Open the online store')}</a><button class="btn primary">${L('Enregistrer', 'Save')}</button></div></form></div>`;
  ctx.el.querySelector('#f').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    try { await api.put('/api/shop/web/settings', { enabled: f.enabled.checked, cod: f.cod.checked, tagline: f.tagline.value, about: f.about.value, store_id: f.store_id.value, whatsapp: f.whatsapp.value, pickup_address: f.pickup_address.value, hours: f.hours.value, city: f.city.value, delivery_fee_city: f.delivery_fee_city.value, delivery_fee_other: f.delivery_fee_other.value }); toast(L('Réglages enregistrés', 'Settings saved'), 'ok'); }
    catch (err) { showError(err); }
  });
});
