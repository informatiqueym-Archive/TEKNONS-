// Back office of the online store: orders to prepare and deliver, which
// articles are online (photos, condition, origin, warranty, specs), and settings.
import { api } from './api.js';
import { state, L, esc, money, num, dt, qs, icon, can, canAny, table, field, dialog, toast, showError, confirmDlg } from './ui.js';
import { resetCatalog } from './pos.js';
import { categoriesDialog } from './shop.js';
import { voiceCall } from './call.js';
import { CONDITIONS, GRADES, DEFECTS, DEFECT_GROUPS, conditionLine } from './eshop-terms.js';

export const routes = [];
const R = (path, fn, live = false) => routes.push([path, fn, live]);

const ST = {
  new: ['warn', 'Nouvelle', 'New'], confirmed: ['info', 'Confirmée', 'Confirmed'], shipped: ['info', 'En livraison', 'Out for delivery'],
  delivered: ['ok', 'Livrée', 'Delivered'], cancelled: ['', 'Annulée', 'Cancelled'],
};
const PAY = { mtn_momo: ['MTN MoMo', 'MTN MoMo'], orange_money: ['Orange Money', 'Orange Money'], cod: ['À la livraison', 'On delivery'] };
const PST = { unpaid: ['', 'À encaisser', 'To collect'], pending: ['info', 'Paiement en cours', 'Payment pending'], paid: ['ok', 'Payée', 'Paid'], failed: ['bad', 'Paiement échoué', 'Payment failed'] };
const DELIV = { pickup: ['Retrait en boutique', 'Store pickup'], city: ['Livraison à Douala', 'Delivery in Douala'], other: ['Autre ville', 'Other city'] };
const pay = (k) => L(...(PAY[k] || [k])); const deliv = (k) => L(...(DELIV[k] || [k]));
const lg = () => (state.lang === 'en' ? 'en' : 'fr');
const condName = (k) => CONDITIONS[k]?.[lg()] || k;
const wantedTxt = (o) => (o.wanted_date ? `${new Date(`${o.wanted_date}T12:00:00Z`).toLocaleDateString(state.lang === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}${o.wanted_time ? ` · ${state.lang === 'en' ? o.wanted_time : o.wanted_time.replace(':', ' h ')}` : ''}` : '');
const pillS = (s) => `<span class="pill ${ST[s]?.[0] || ''}">${esc(L(ST[s]?.[1] || s, ST[s]?.[2]))}</span>`;
const pillP = (o) => (o.payment_status === 'pending' && o.pay_declared_at ? `<span class="pill warn">${L('Paiement à vérifier', 'Payment to check')}</span>` : pillP0(o));
const pillP0 = (o) => `<span class="pill ${PST[o.payment_status]?.[0] || ''}">${esc(L(PST[o.payment_status]?.[1] || o.payment_status, PST[o.payment_status]?.[2]))}</span>`;
const when = (iso) => new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const wa = (phone) => String(phone || '').replace(/\D/g, '').replace(/^(6\d{8})$/, '237$1');

export function nav(item) {
  return `<h6>${L('Boutique en ligne', 'Online store')}</h6>
  ${item('/web/orders', 'truck', 'Commandes en ligne', 'Online orders', canAny('pos', 'sales', 'read'))}
  ${item('/web/items', 'tag', 'Articles en ligne', 'Online products', canAny('stock', 'settings', 'read'))}
  ${item('/web/import', 'download', 'Importer des articles', 'Import products', can('stock') || can('settings'))}
  ${item('/web/chats', 'chat', 'Discussions clients', 'Customer chats', canAny('pos', 'sales', 'read'))}
  ${item('/web/messages', 'star', 'Avis, questions et offres', 'Reviews, questions & offers', canAny('pos', 'sales', 'read'))}
  ${item('/web/promos', 'percent', 'Promotions en ligne', 'Online promotions', can('settings'))}
  ${item('/web/settings', 'gear', 'Réglages de la boutique', 'Store settings', can('settings'))}
  <a href="#boutique" target="_self">${icon('eye')}<span>${L('Voir la boutique', 'View the store')}</span></a>`;
}

/** Banner for the dashboard: online orders waiting for the team. */
export async function dashBanner() {
  let extra = '';
  try {
    const { counts: m } = await api.get('/api/shop/web/reviews?kind=offer_pending');
    if (m.offers || m.questions) extra = `<a class="card" href="#/web/messages" style="display:flex;gap:12px;align-items:center;margin-bottom:16px;border-color:var(--amber, #d97706);background:#fff8eb;color:inherit;text-decoration:none">
      <span style="color:#b45309">${icon('star')}</span><span style="flex:1"><b>${m.offers ? `${m.offers} ${L('offre(s) de prix à accepter ou refuser', 'price offer(s) to accept or decline')}` : ''}${m.offers && m.questions ? ' · ' : ''}${m.questions ? `${m.questions} ${L('question(s) de clients sans réponse', 'unanswered customer question(s)')}` : ''}</b></span><span class="btn sm">${L('Répondre', 'Reply')}</span></a>`;
  } catch { /* no access */ }
  try {
    const { n } = await api.get('/api/shop/web/chats/unread');
    if (n) extra = `<a class="card" href="#/web/chats" style="display:flex;gap:12px;align-items:center;margin-bottom:16px;border-color:#16a34a;background:#effaf3;color:inherit;text-decoration:none"><span style="color:#15803d">${icon('chat')}</span><span style="flex:1"><b>${n} ${L('discussion(s) client sans réponse', 'customer chat(s) waiting for a reply')}</b></span><span class="btn sm primary">${L('Répondre', 'Reply')}</span></a>` + extra;
  } catch { /* no access */ }
  return extra + await ordersBanner();
}
async function ordersBanner() {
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
  const tabs = [['open', L('À traiter', 'To handle'), open], ['new', L('Nouvelles', 'New'), counts.new], ['confirmed', L('Confirmées', 'Confirmed'), counts.confirmed], ['shipped', L('En livraison', 'Out for delivery'), counts.shipped], ['delivered', L('Livrées', 'Delivered'), counts.delivered], ['cancelled', L('Annulées', 'Cancelled'), counts.cancelled], ['', L('Toutes', 'All')]];
  ctx.el.innerHTML = `<div class="filters"><div class="tabs">${tabs.map(([k, l, n]) => `<a href="#/web/orders${qs({ status: k || 'all' })}" class="${(status === 'all' ? '' : status) === k ? 'on' : ''}">${esc(l)}${n ? ` (${n})` : ''}</a>`).join('')}</div></div>
  ${table({ rows, href: (o) => `/web/order/${o.id}`, columns: [
    { label: 'N°', render: (o) => `<span class="mono">${esc(o.number)}</span><div class="muted sm">${when(o.created_at)}</div>` },
    { label: L('Client et articles', 'Customer & items'), render: (o) => `<b>${esc(o.name)}</b> <span class="muted sm">${esc(o.phone)}</span><div class="muted sm">${esc(o.items || '')}</div>` },
    { label: L('Livraison', 'Delivery'), render: (o) => `${esc(deliv(o.delivery))}${o.wanted_date ? `<div class="sm"><b>${esc(wantedTxt(o))}</b></div>` : ''}<div class="muted sm">${esc(o.delivery === 'pickup' ? '' : [o.area, o.delivery === 'other' ? o.city : ''].filter(Boolean).join(', ') || o.city)}</div>` },
    { label: 'Total', cls: 'r num', render: (o) => `<b>${money(o.total)}</b><div class="muted sm">${esc(pay(o.payment_method))}</div>` },
    { label: L('Paiement', 'Payment'), hideM: true, render: pillP }, { label: L('Statut', 'Status'), render: (o) => pillS(o.status) }],
  empty: `<b>${L('Aucune commande ici', 'No orders here')}</b>${L('Les commandes passées sur la boutique en ligne arrivent ici, avec une alerte.', 'Orders placed on the online store arrive here, with an alert.')}` })}`;
}, true);

R('/web/order/:id', async (ctx) => {
  const o = await api.get(`/api/shop/web/orders/${ctx.params.id}`);
  ctx.title(`${L('Commande', 'Order')} ${o.number}`);
  const phone = wa(o.phone);
  const E = o.lang === 'en';
  const msg = E ? {
    new: `Hello ${o.name}, ${state.me.company.name} has received your order ${o.number} (${money(o.total)})${o.wanted_date ? ` for ${wantedTxt(o)}` : ''}. We will call you to confirm.`,
    confirmed: `Hello ${o.name}, your order ${o.number} is confirmed and being prepared.`,
    shipped: o.delivery === 'pickup' ? `Hello ${o.name}, your order ${o.number} is ready. You can pick it up at the shop.` : `Hello ${o.name}, your order ${o.number} is on its way. The driver will call you on arrival.`,
    delivered: `Thank you ${o.name} for your purchase at ${state.me.company.name}! Keep your receipt for the warranty.`,
    cancelled: `Hello ${o.name}, your order ${o.number} has been cancelled.`,
  }[o.status] : {
    new: `Bonjour ${o.name}, ${state.me.company.name} a bien reçu votre commande ${o.number} (${money(o.total)})${o.wanted_date ? ` pour ${wantedTxt(o)}` : ''}. Nous vous rappelons pour confirmer.`,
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
  ctx.el.innerHTML = `<div class="card"><div class="doc-head"><div><div class="muted">${esc(deliv(o.delivery))} · ${L('commandée le', 'ordered')} ${when(o.created_at)}</div><h2 style="margin:2px 0">${esc(o.name)}</h2>
      <div><a href="tel:+${phone}">${esc(o.phone)}</a>${o.email ? ` · ${esc(o.email)}` : ''}</div>${o.wanted_date ? `<div style="margin-top:8px;font-size:17px"><b>${esc(o.delivery === 'pickup' ? L('Passe en boutique', 'Comes to the shop') : o.delivery === 'other' ? L('Expédition', 'Dispatch') : L('Livrer', 'Deliver'))} : ${esc(wantedTxt(o))}</b></div>` : ''}
      ${o.delivery !== 'pickup' ? `<div style="margin-top:4px">${esc([o.area, o.city].filter(Boolean).join(', ') || o.address)}</div>${o.landmark ? `<div class="muted">${L('Repère', 'Landmark')} : ${esc(o.landmark)}</div>` : ''}
        ${o.lat != null ? `<div style="margin-top:6px"><a class="btn sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${o.lat},${o.lng}">${icon('eye')}${L('Voir la position sur la carte', 'Open location on the map')}</a></div>` : `<div class="muted sm">${L('Pas de position GPS : appelez le client pour le repère.', 'No GPS location: call the customer for directions.')}</div>`}` : ''}
      ${o.note ? `<p style="margin:8px 0 0">« ${esc(o.note)} »</p>` : ''}${o.lang === 'en' ? `<div class="muted sm" style="margin-top:6px">${L('Le client a commandé en anglais.', 'The customer ordered in English.')}</div>` : ''}</div>
      <div class="r"><div class="doc-amount">${money(o.total)}</div><div class="muted">${esc(pay(o.payment_method))}</div><div style="margin-top:6px">${pillS(o.status)} ${pillP(o)}</div>
      ${o.momo_tx ? `<div class="muted sm">Transaction ${esc(o.momo_tx)}</div>` : ''}${o.sale_id ? `<div style="margin-top:6px"><a href="#/pos/sale/${o.sale_id}">${L('Ticket', 'Receipt')} ${esc(o.sale_number || '')}</a></div>` : ''}</div></div>
    ${o.payment_status === 'pending' && o.pay_declared_at ? `<div class="card" style="margin:14px 0 0;border-color:#d97706;background:#fff8eb">
      <b style="font-size:16px">${L('Le client dit avoir payé', 'The customer says they paid')} ${money(o.total)} ${L('par', 'by')} ${esc(pay(o.payment_method))}</b>
      <div style="margin-top:4px">${L('Depuis le', 'From')} <b>${esc(o.momo_phone || o.phone)}</b> · ${L('ID de transaction', 'Transaction ID')} <b>${esc(o.momo_tx)}</b> · ${when(o.pay_declared_at)}</div>
      <div class="muted sm" style="margin-top:4px">${L('Vérifiez dans votre compte marchand (SMS ou application) que cet argent est bien arrivé avant de livrer.', 'Check in your merchant account (SMS or app) that the money has arrived before delivering.')}</div>
      <div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="btn primary" id="pay-ok">${L('Paiement reçu', 'Payment received')}</button><button class="btn" id="pay-no">${L('Pas trouvé', 'Not found')}</button></div></div>` : ''}
    ${o.status !== 'cancelled' ? `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:14px">${steps.map((s, i) => `<div style="text-align:center;font-size:13px;font-weight:600;color:${i <= idx ? 'var(--ink)' : 'var(--muted)'}"><div style="height:6px;border-radius:99px;margin-bottom:6px;background:${i <= idx ? 'var(--blue)' : 'var(--line)'}"></div>${esc(s === 'shipped' && o.delivery === 'pickup' ? L('Prête', 'Ready') : L(ST[s][1], ST[s][2]))}</div>`).join('')}</div>` : ''}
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
        body: `<p style="margin-top:0">${L('Le client paie', 'The customer pays')} <b>${money(o.total)}</b>${o.delivery_fee ? ` (${L('dont livraison', 'incl. delivery')} ${money(o.delivery_fee)})` : ''}.</p><div class="form">${field({ name: 'payment_method', label: L('Moyen de paiement', 'Payment method'), type: 'select', options: [['cash', L('Espèces', 'Cash')], ['mtn_momo', 'MTN MoMo'], ['orange_money', 'Orange Money'], ['card', L('Carte bancaire', 'Card')]] })}</div>` });
      if (v) setStatus(to, { payment_method: v.payment_method });
      return;
    }
    setStatus(to);
  }));
  const payCheck = async (received) => { try { await api.post(`/api/shop/web/orders/${o.id}/payment`, { received }); toast(received ? L('Paiement confirmé : le client le voit sur sa commande', 'Payment confirmed: the customer sees it on the order') : L('Le client est prévenu que le paiement n\'a pas été trouvé', 'The customer is told the payment was not found'), 'ok'); ctx.rerender(); } catch (e) { showError(e); } };
  document.getElementById('pay-ok')?.addEventListener('click', () => payCheck(true));
  document.getElementById('pay-no')?.addEventListener('click', async () => { if (await confirmDlg(L('Paiement introuvable', 'Payment not found'), L('Le client verra que son paiement n\'a pas été trouvé et pourra renvoyer le bon ID.', 'The customer will see the payment was not found and can send the right ID.'))) payCheck(false); });
  document.getElementById('cancel')?.addEventListener('click', async () => {
    if (!await confirmDlg(L('Annuler la commande', 'Cancel order'), o.payment_status === 'paid' ? L('Ce client a déjà payé : pensez à le rembourser. Les articles redeviennent disponibles.', 'This customer already paid: remember to refund. Items become available again.') : L('Les articles redeviennent disponibles à la vente.', 'Items become available again.'), L('Annuler la commande', 'Cancel order'), true)) return;
    setStatus('cancelled');
  });
}, true);

// ---------------- Articles online ----------------
R('/web/items', async (ctx) => {
  setTimeout(() => document.getElementById('cats')?.addEventListener('click', () => categoriesDialog().then(() => ctx.rerender())));
  ctx.title(L('Articles en ligne', 'Online products'));
  ctx.actions(`<a class="btn" href="#boutique">${icon('eye')}<span class="hide-m">${L('Voir la boutique', 'View store')}</span></a>${can('stock') || can('settings') ? `<button class="btn" id="cats" type="button">${icon('tag')}<span class="hide-m">${L('Catégories', 'Categories')}</span></button>` : ''}<a class="btn" href="#/web/import">${icon('download')}<span class="hide-m">${L('Importer (Excel)', 'Import (Excel)')}</span></a><a class="btn primary" href="#/web/item/new">${icon('plus')}<span class="hide-m">${L('Nouvel article', 'New product')}</span></a>`);
  const rows = await api.get('/api/shop/web/items');
  const edit = canAny('stock', 'settings');
  const q = (ctx.query.q || '').toLowerCase(); const f = ctx.query.f || '';
  const list = rows.filter((r) => (!q || r.name.toLowerCase().includes(q) || r.brand.toLowerCase().includes(q)) && (f !== 'on' || r.published) && (f !== 'off' || !r.published) && (f !== 'nophoto' || !r.n_photos) && (f !== 'pieces' || r.condition === 'pieces'));
  const nOn = rows.filter((r) => r.published).length;
  ctx.el.innerHTML = `<p class="muted" style="margin-top:0">${nOn} ${L('article(s) en ligne sur', 'online out of')} ${rows.length}. ${L('Le stock affiché aux clients est celui de la boutique, moins les commandes en cours.', 'Customers see shop stock minus open orders.')}</p>
    <div class="filters"><input type="search" class="in" id="q" placeholder="${L('Rechercher', 'Search')}" value="${esc(ctx.query.q || '')}">
    <div class="tabs">${[['', L('Tous', 'All')], ['on', L('En ligne', 'Online')], ['off', L('Hors ligne', 'Offline')], ['nophoto', L('Sans photo', 'No photo')], ['pieces', L('Pour pièces', 'For parts')]].map(([k, l]) => `<a href="#/web/items${qs({ q: ctx.query.q, f: k })}" class="${f === k ? 'on' : ''}">${l}</a>`).join('')}</div></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px">${list.map((r) => `<div class="card" style="padding:0;overflow:hidden;display:flex;flex-direction:column">
      <a href="#/web/item/${r.id}" style="display:block;aspect-ratio:4/3;background:var(--surface2)">${r.photo ? `<img src="${esc(r.photo)}" alt="" style="width:100%;height:100%;object-fit:cover">` : `<span class="muted" style="display:grid;place-items:center;height:100%">${L('Ajouter des photos', 'Add photos')}</span>`}</a>
      <div style="padding:10px 12px;display:grid;gap:4px;flex:1"><a href="#/web/item/${r.id}"><b>${esc(r.name)}</b></a><div class="muted sm"><b>${esc(condName(r.condition))}</b>${r.origin ? ` · ${esc(r.origin)}` : ''}</div>${(r.defects || []).length || r.defects_note ? `<div class="sm" style="color:#b25e00">${(r.defects || []).length + (r.defects_note ? 1 : 0)} ${L('défaut(s) signalé(s)', 'defect(s) listed')}</div>` : ''}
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
  const isNew = ctx.params.id === 'new';
  const it = isNew ? { id: 0, name: '', photos: [], specs: [], defects: [], defects_note: '', condition: 'occasion', grade: 'tres_bon', published: true, featured: false, brand: '', origin: '', warranty_months: 3, new_price: 0, description: '', description_en: '', price: 0, stock: 0, reserved: 0, available: 0 }
    : await api.get(`/api/shop/web/items/${ctx.params.id}`);
  ctx.title(isNew ? L('Nouvel article', 'New product') : it.name);
  const edit = canAny('stock', 'settings');
  let photos = [...it.photos]; let specs = it.specs.length ? it.specs.map((s) => [...s]) : [['', '']];
  const defects = new Set(it.defects || []);
  if (!isNew) ctx.actions(`<a class="btn" target="_blank" href="/print/shop/labels?ids=${it.id}&kind=qr&copies=1">${icon('print')}<span class="hide-m">${L('Étiquette QR', 'QR label')}</span></a><a class="btn" href="#/shop/item/${it.id}">${L('Fiche caisse et stock', 'Till & stock card')}</a>${it.published ? `<a class="btn" href="#boutique/a/${it.id}">${icon('eye')}<span class="hide-m">${L('Voir en ligne', 'View online')}</span></a>` : ''}`);
  const cats = state.shop?.categories || [];
  const condCards = Object.entries(CONDITIONS).map(([k, c]) => `<label class="card" style="padding:10px 12px;margin:0;cursor:pointer;display:flex;gap:8px;align-items:flex-start;${it.condition === k ? 'border-color:var(--blue);background:var(--blue-l)' : ''}" data-cc="${k}">
    <input type="radio" name="condition" value="${k}" ${it.condition === k ? 'checked' : ''} ${edit ? '' : 'disabled'} style="margin-top:3px"><span><b>${esc(c[lg()])}</b><br><span class="muted sm">${esc(c[`hint_${lg()}`])}</span></span></label>`).join('');
  const defectBoxes = Object.entries(DEFECT_GROUPS).map(([g, gl]) => `<div style="margin-top:8px"><div class="muted sm" style="font-weight:700;text-transform:uppercase;letter-spacing:.03em">${esc(gl[lg()])}</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:2px 12px;margin-top:4px">${Object.entries(DEFECTS).filter(([, d]) => d.g === g).map(([k, d]) => `<label class="check"><input type="checkbox" data-def="${k}" ${defects.has(k) ? 'checked' : ''} ${edit ? '' : 'disabled'}> ${esc(d[lg()])}</label>`).join('')}</div></div>`).join('');
  ctx.el.innerHTML = `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));align-items:start">
    <div class="card"><h3 style="margin-top:0">${L('Photos', 'Photos')}</h3><div id="ph" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px"></div>
      ${edit ? `<label class="btn" style="margin-top:10px">${icon('plus')}${L('Ajouter des photos', 'Add photos')}<input type="file" accept="image/*" multiple id="up" hidden></label><p class="muted sm">${L('La première photo est celle du catalogue. Photographiez l\'appareil réel : face, dos, et chaque défaut de près.', 'The first photo shows in the catalogue. Shoot the real device: front, back, and each defect up close.')}</p>` : ''}
      <h3>${L('Caractéristiques', 'Specs')}</h3><div id="sp"></div>${edit ? `<button class="btn sm" id="addsp" type="button">${icon('plus')}${L('Ligne', 'Row')}</button>` : ''}</div>
    <form id="f" class="card"><div class="form f2">
      ${isNew ? `${field({ name: 'name', label: L('Nom de l\'article', 'Product name'), required: true, span: true, placeholder: 'iPhone 12 64 Go – Noir' })}
        ${field({ name: 'category_id', label: L('Catégorie', 'Category'), type: 'select', options: [['', '—'], ...cats.map((c) => [c.id, c.name])] })}${field({ name: 'brand', label: L('Marque', 'Brand'), value: it.brand })}
        ${field({ name: 'retail_price', label: L('Prix de vente (FCFA)', 'Selling price (FCFA)'), type: 'number', min: 0, required: true })}${field({ name: 'purchase_price', label: L('Prix d\'achat (FCFA)', 'Purchase price (FCFA)'), type: 'number', min: 0, hint: L('Pour calculer votre marge, jamais affiché.', 'For your margin, never shown.') })}
        ${field({ name: 'qty', label: L('Quantité reçue', 'Quantity received'), type: 'number', min: 0, value: 1 })}${field({ name: 'barcode', label: L('IMEI, n° de série ou code-barres', 'IMEI, serial or barcode'), value: ctx.query.barcode || '', placeholder: L('Vide : un code est créé', 'Empty: a code is created') })}`
    : `<div style="grid-column:1/-1" class="row muted sm">${L('Prix de vente', 'Price')} <b style="color:var(--ink)">${money(it.price)}</b> · ${L('stock boutique', 'shop stock')} ${num(it.stock)} · ${L('réservé en ligne', 'reserved online')} ${num(it.reserved)} · ${L('disponible', 'available')} <b>${num(it.available)}</b></div>${field({ name: 'brand', label: L('Marque', 'Brand'), value: it.brand })}`}
      ${field({ name: 'origin', label: L('Provenance', 'Origin'), value: it.origin, placeholder: 'USA, Europe (Belgique)…' })}
      <div style="grid-column:1/-1"><div class="fld" style="margin-bottom:6px">${L('État', 'Condition')} *</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px" id="conds">${condCards}</div></div>
      <div id="gradew">${field({ name: 'grade', label: L('Aspect', 'Cosmetic grade'), type: 'select', options: Object.entries(GRADES).map(([k, g]) => [k, g[lg()]]), value: it.grade || 'tres_bon' })}</div>
      ${field({ name: 'warranty_months', label: L('Garantie (mois)', 'Warranty (months)'), type: 'number', min: 0, value: it.warranty_months })}
      <div style="grid-column:1/-1;border:1px solid var(--line);border-radius:12px;padding:10px 12px"><b>${L('Défauts : cochez tout ce qui ne va pas', 'Defects: tick everything that is wrong')}</b><div class="muted sm">${L('Le client voit cette liste en évidence sur la fiche, avant d\'acheter. Rien de coché = « aucun défaut ».', 'Customers see this list clearly on the listing before buying. Nothing ticked = "no defects".')}</div>
        ${defectBoxes}
        ${field({ name: 'defects_note', label: L('Autre défaut (texte libre)', 'Other defect (free text)'), value: it.defects_note, placeholder: L('Ex. : le son coupe parfois dans l\'écouteur gauche', 'E.g. sound sometimes cuts out in the left earpiece') })}
        <div style="margin-top:10px"><b>${L('Photos des défauts', 'Defect photos')}</b><div class="muted sm">${L('Photographiez de près chaque rayure, fissure ou pièce abîmée, et dites ce qu\'on voit. Le client les voit dans l\'encadré « État ».', 'Take a close-up of each scratch, crack or damaged part and say what it shows. Customers see them in the "Condition" box.')}</div>
          <div id="dph" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px;margin-top:8px"></div>
          ${edit ? `<label class="btn sm" style="margin-top:8px">${icon('plus')}${L('Ajouter une photo de défaut', 'Add a defect photo')}<input type="file" accept="image/*" capture="environment" multiple id="dup" hidden></label>` : ''}</div></div>
      ${field({ name: 'new_price', label: L('Prix neuf (barré)', 'New price (crossed out)'), type: 'number', min: 0, value: it.new_price || '' })}
      ${field({ name: 'published', label: L('Visible sur la boutique en ligne', 'Visible on the online store'), type: 'checkbox', value: it.published })}${field({ name: 'featured', label: L('Coup de cœur (en tête de la boutique)', 'Featured'), type: 'checkbox', value: it.featured })}
      ${field({ name: 'description', label: L('L\'avis du technicien, en français', 'Technician notes, in French'), type: 'textarea', value: it.description, span: true })}
      ${field({ name: 'description_en', label: L('L\'avis du technicien, en anglais (facultatif)', 'Technician notes, in English (optional)'), type: 'textarea', value: it.description_en, span: true, hint: L('Montré aux clients qui lisent la boutique en anglais.', 'Shown to customers who read the store in English.') })}
      ${edit ? `<div style="grid-column:1/-1;text-align:right"><button class="btn primary">${isNew ? L('Créer l\'article', 'Create product') : L('Enregistrer', 'Save')}</button></div>` : ''}</div></form></div>`;
  const syncCond = () => {
    const v = ctx.el.querySelector('[name=condition]:checked')?.value;
    ctx.el.querySelector('#gradew').hidden = !['occasion', 'reconditionne'].includes(v);
    ctx.el.querySelectorAll('[data-cc]').forEach((c) => { const on = c.dataset.cc === v; c.style.borderColor = on ? 'var(--blue)' : ''; c.style.background = on ? 'var(--blue-l)' : ''; });
  };
  ctx.el.querySelector('#conds').addEventListener('change', syncCond); syncCond();
  ctx.el.querySelectorAll('[data-def]').forEach((c) => (c.onchange = () => { if (c.checked) defects.add(c.dataset.def); else defects.delete(c.dataset.def); }));
  const drawPh = () => { ctx.el.querySelector('#ph').innerHTML = photos.map((p, i) => `<div style="position:relative;aspect-ratio:1;border-radius:10px;overflow:hidden;background:var(--surface2)"><img src="${esc(p)}" alt="" style="width:100%;height:100%;object-fit:cover">
    ${edit ? `<div style="position:absolute;inset:auto 4px 4px 4px;display:flex;gap:4px;justify-content:flex-end">${i ? `<button type="button" class="btn sm" data-first="${i}" title="${L('Mettre en premier', 'Make first')}">★</button>` : ''}<button type="button" class="btn sm danger" data-del="${i}" aria-label="${L('Supprimer', 'Delete')}">${icon('x')}</button></div>` : ''}</div>`).join('') || `<div class="muted">${L('Aucune photo', 'No photo')}</div>`;
    ctx.el.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => { photos.splice(Number(b.dataset.del), 1); drawPh(); }));
    ctx.el.querySelectorAll('[data-first]').forEach((b) => (b.onclick = () => { const [p] = photos.splice(Number(b.dataset.first), 1); photos.unshift(p); drawPh(); })); };
  const drawSp = () => { ctx.el.querySelector('#sp').innerHTML = specs.map(([k, v], i) => `<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><input class="in" data-k="${i}" value="${esc(k)}" placeholder="${L('Batterie', 'Battery')}" style="flex:1" ${edit ? '' : 'readonly'} list="spk"><input class="in" data-v="${i}" value="${esc(v)}" placeholder="89 %" style="flex:1.4" ${edit ? '' : 'readonly'}>${edit ? `<button type="button" class="btn sm ghost" data-rm="${i}" aria-label="${L('Supprimer', 'Delete')}">${icon('x')}</button>` : ''}</div>`).join('')
      + `<datalist id="spk">${['Stockage', 'Batterie', 'Écran', 'Réseau', 'Processeur', 'Mémoire', 'Système', 'Clavier', 'Inclus', 'Couleur', 'Taille', 'Résolution', 'Double SIM'].map((x) => `<option value="${x}">`).join('')}</datalist>`;
    ctx.el.querySelectorAll('[data-k]').forEach((x) => (x.oninput = () => { specs[x.dataset.k][0] = x.value; }));
    ctx.el.querySelectorAll('[data-v]').forEach((x) => (x.oninput = () => { specs[x.dataset.v][1] = x.value; }));
    ctx.el.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { specs.splice(Number(b.dataset.rm), 1); drawSp(); })); };
  let dphotos = (it.defect_photos || []).map((d) => ({ ...d }));
  const drawDph = () => { ctx.el.querySelector('#dph').innerHTML = dphotos.map((d, i) => `<div style="border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#fff"><div style="position:relative;aspect-ratio:4/3;background:var(--surface2)"><img src="${esc(d.src)}" alt="" style="width:100%;height:100%;object-fit:cover">
      ${edit ? `<button type="button" class="btn sm danger" data-ddel="${i}" style="position:absolute;top:4px;right:4px" aria-label="${L('Supprimer', 'Delete')}">✕</button>` : ''}</div>
      <input class="in" data-dnote="${i}" value="${esc(d.note)}" placeholder="${L('Ex. : rayure coin haut gauche', 'E.g. scratch top left corner')}" style="border:0;border-top:1px solid var(--line);border-radius:0;width:100%" ${edit ? '' : 'readonly'} maxlength="140"></div>`).join('')
      || `<div class="muted sm">${L('Aucune photo de défaut.', 'No defect photo.')}</div>`;
    ctx.el.querySelectorAll('[data-ddel]').forEach((b) => (b.onclick = () => { dphotos.splice(Number(b.dataset.ddel), 1); drawDph(); }));
    ctx.el.querySelectorAll('[data-dnote]').forEach((x) => (x.oninput = () => { dphotos[x.dataset.dnote].note = x.value; })); };
  drawPh(); drawSp(); drawDph();
  ctx.el.querySelector('#dup')?.addEventListener('change', async (e) => {
    for (const file of [...e.target.files].slice(0, 8 - dphotos.length)) { try { dphotos.push({ src: await shrink(file), note: '' }); } catch (err) { showError(err); } }
    e.target.value = ''; drawDph(); ctx.el.querySelector(`[data-dnote="${dphotos.length - 1}"]`)?.focus();
  });
  ctx.el.querySelector('#addsp')?.addEventListener('click', () => { specs.push(['', '']); drawSp(); });
  ctx.el.querySelector('#up')?.addEventListener('change', async (e) => {
    for (const file of [...e.target.files].slice(0, 8 - photos.length)) { try { photos.push(await shrink(file)); } catch (err) { showError(err); } }
    e.target.value = ''; drawPh();
  });
  ctx.el.querySelector('#f').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    const web = { published: f.published.checked, featured: f.featured.checked, brand: f.brand.value, condition: f.condition.value, grade: ['occasion', 'reconditionne'].includes(f.condition.value) ? f.grade.value : '',
      defects: [...defects], defects_note: f.defects_note.value, origin: f.origin.value, warranty_months: f.warranty_months.value || 0, new_price: f.new_price.value || 0,
      description: f.description.value, description_en: f.description_en.value, specs: specs.filter(([k]) => k.trim()), photos, defect_photos: dphotos };
    try {
      let id = it.id;
      if (isNew) {
        if (!f.name.value.trim() || !(Number(f.retail_price.value) > 0)) throw new Error(L('Indiquez le nom et le prix de vente.', 'Enter the name and the selling price.'));
        const created = await api.post('/api/shop/items', { name: f.name.value.trim(), category_id: f.category_id.value || null, retail_price: Number(f.retail_price.value), purchase_price: Number(f.purchase_price.value) || 0,
          barcode: f.barcode.value.trim() || undefined, generate_barcode: !f.barcode.value.trim(), unit: 'u', min_stock: 0 });
        id = created.id;
        const qty = Number(f.qty.value) || 0; const store = qty > 0 ? (await api.get('/api/shop/web/settings')).store_id : null;
        if (qty > 0 && store) await api.post('/api/shop/stock/adjust', { store_id: store, product_id: id, kind: 'receipt', qty, unit_cost: Number(f.purchase_price.value) || 0, note: L('Saisie de l\'article', 'Product entry') });
      }
      await api.put(`/api/shop/web/items/${id}`, web);
      resetCatalog?.();
      toast(isNew ? L('Article créé et mis en vente', 'Product created and on sale') : L('Fiche en ligne enregistrée', 'Saved'), 'ok');
      if (isNew) location.hash = `#/web/item/${id}`; else ctx.rerender();
    } catch (err) { showError(err); }
  });
});



// ---------------- Incoming internet calls from the online store ----------------
// Every open back-office page listens for calls; the screen shows the customer and the article.
const seenCalls = new Set(); let ringCtx = null; let ringTimer = null;
const ring = (on) => {
  clearInterval(ringTimer); ringTimer = null; if (!on) return;
  const beep = () => { try { ringCtx = ringCtx || new (window.AudioContext || window.webkitAudioContext)(); const o = ringCtx.createOscillator(); const g = ringCtx.createGain(); o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(ringCtx.destination); o.start(); o.stop(ringCtx.currentTime + 0.35); } catch { /* no sound */ } };
  beep(); ringTimer = setInterval(beep, 1200);
};
setInterval(async () => {
  if (!state.me || !canAny('pos', 'sales', 'read') || document.querySelector('.vc') || document.hidden) return;
  let list; try { list = await api.get('/api/shop/web/calls/ringing'); } catch { return; }
  const c = list.find((x) => !seenCalls.has(x.id)); if (!c) return;
  seenCalls.add(c.id); ring(true);
  let ice = []; try { ice = (await api.get('/api/shop/web/ice')).iceServers; } catch { /* default */ }
  voiceCall({ role: 'callee', title: c.customer || c.phone, sub: `${c.item} · ${money(c.price)}`, photo: c.photo, offer: c.offer, iceServers: ice, L,
    send: async (desc) => { ring(false); await api.post(`/api/shop/web/calls/${c.id}/answer`, { answer: { type: desc.type, sdp: desc.sdp } }); },
    status: () => api.get(`/api/shop/web/calls/${c.id}`),
    hangup: (decline) => { ring(false); return api.post(`/api/shop/web/calls/${c.id}/end`, { decline: !!decline }); },
    onClose: () => { ring(false); if (location.hash.startsWith('#/web/chats')) window.dispatchEvent(new HashChangeEvent('hashchange')); } });
}, 3000);

// ---------------- Customer chats (one conversation per customer and article) ----------------
let chatPoll = null;
R('/web/chats', async (ctx) => {
  ctx.title(L('Discussions clients', 'Customer chats'));
  clearInterval(chatPoll);
  const sel = ctx.query.c ? ctx.query.c.split('-').map(Number) : null;
  const ago = (iso) => new Date(iso).toLocaleString(state.lang === 'en' ? 'en-GB' : 'fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const callTxt = (m) => { const b = m.body || ''; if (b.startsWith('ok:')) { const t = Number(b.slice(3)); return `${L('Appel internet', 'Internet call')} · ${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')} s`; }
    return b === 'missed' ? L('Appel manqué : rappelez le client', 'Missed call: call the customer back') : b === 'declined' ? L('Appel refusé', 'Call declined') : L('Le client a appelé depuis la fiche', 'The customer called from the item page'); };
  const lastTxt = (m) => (m.kind === 'call' ? `📞 ${callTxt(m)}` : m.kind === 'whatsapp' ? `WhatsApp` : `${m.sender === 'shop' ? L('Vous : ', 'You: ') : ''}${m.body}`);
  ctx.el.innerHTML = `<div class="chat-wrap" style="display:grid;grid-template-columns:minmax(260px,340px) minmax(0,1fr);gap:14px;align-items:start">
    <div class="card" style="padding:0;overflow:hidden"><div id="cl" style="max-height:calc(100vh - 170px);overflow-y:auto"></div></div>
    <div class="card" id="cv" style="padding:0;overflow:hidden;min-height:420px"></div></div>
    <style>.chat-back{display:none}@media(max-width:860px){.chat-back{display:inline-flex}.chat-wrap{grid-template-columns:minmax(0,1fr) !important}.chat-wrap ${sel ? '>div:first-child' : '#cv'}{display:none}}
    .cl-row{display:flex;gap:10px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--line);color:inherit;text-decoration:none}.cl-row.on{background:var(--blue-l)}.cl-row img{width:44px;height:44px;border-radius:8px;object-fit:cover;background:var(--surface2);flex:none}
    .cl-row .t{flex:1;min-width:0}.cl-row .t div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bub{max-width:78%;padding:8px 12px;border-radius:14px;line-height:1.4;word-wrap:break-word}.bub time{display:block;font-size:11px;opacity:.7;margin-top:3px;text-align:right}
    .bub.me{align-self:flex-end;background:var(--blue);color:#fff;border-bottom-right-radius:4px}.bub.them{align-self:flex-start;background:#fff;border:1px solid var(--line);border-bottom-left-radius:4px}.sysm{align-self:center;font-size:12px;color:var(--muted);background:#fff8eb;border-radius:99px;padding:3px 10px}</style>`;
  const drawList = async () => {
    const rows = await api.get('/api/shop/web/chats');
    ctx.el.querySelector('#cl').innerHTML = rows.map((r) => `<a class="cl-row ${sel && sel[0] === r.partner_id && sel[1] === r.product_id ? 'on' : ''}" href="#/web/chats?c=${r.partner_id}-${r.product_id}">${r.photo ? `<img src="${esc(r.photo)}" alt="">` : '<img alt="">'}
      <div class="t"><div><b>${esc(r.customer || r.phone)}</b></div><div class="muted sm">${esc(r.item)}</div><div class="sm">${esc(lastTxt(r.last))}</div></div>
      <div style="text-align:right;flex:none"><div class="muted sm">${ago(r.last.created_at)}</div>${r.unread ? `<span class="pill warn">${r.unread}</span>` : ''}</div></a>`).join('')
      || `<div class="empty" style="padding:24px"><b>${L('Aucune discussion pour le moment', 'No chats yet')}</b><p class="muted">${L('Les clients écrivent depuis la fiche d\'un article, bouton « Écrire ». Vous voyez tout de suite l\'article concerné.', 'Customers write from an item page with the "Message" button. You see the item right away.')}</p></div>`;
    return rows;
  };
  let lastN = -1;
  const drawConv = async (force) => {
    const cv = ctx.el.querySelector('#cv');
    if (!sel) { cv.innerHTML = `<div class="empty" style="padding:40px"><b>${L('Choisissez une discussion', 'Pick a chat')}</b></div>`; return; }
    const d = await api.get(`/api/shop/web/chats/${sel[0]}/${sel[1]}`);
    if (!force && d.messages.length === lastN) return; lastN = d.messages.length;
    const wa = String(d.customer.phone || '').replace(/\D/g, '').replace(/^(6\d{8})$/, '237$1');
    const keep = cv.querySelector('textarea')?.value || '';
    cv.innerHTML = `<div style="display:flex;gap:12px;align-items:center;padding:12px;border-bottom:1px solid var(--line);flex-wrap:wrap">
        <a href="#/web/chats" class="btn sm chat-back">←</a>
        ${d.item.photo ? `<img src="${esc(d.item.photo)}" alt="" style="width:56px;height:56px;border-radius:10px;object-fit:cover">` : ''}
        <div style="flex:1;min-width:180px"><a href="#/web/item/${d.item.id}"><b>${esc(d.item.name)}</b></a><div class="muted sm">${money(d.item.price)} · ${L('stock', 'stock')} ${num(d.item.stock)}</div><div class="sm"><b>${esc(d.customer.name)}</b> · ${esc(d.customer.phone)}</div></div>
        <a class="btn sm" href="tel:+${wa}">${icon('phone')}${L('Appeler', 'Call')}</a><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(L(`Bonjour ${d.customer.name.split(' ')[0]}, au sujet de « ${d.item.name} » : `, `Hello ${d.customer.name.split(' ')[0]}, about "${d.item.name}": `))}">WhatsApp</a></div>
      <div id="msgs" style="display:flex;flex-direction:column;gap:8px;padding:14px;background:var(--surface2);height:calc(100vh - 330px);min-height:260px;overflow-y:auto">
        ${d.messages.map((m) => m.kind === 'call' ? `<div class="sysm">📞 ${callTxt(m)} · ${ago(m.created_at)}</div>`
          : m.kind === 'whatsapp' ? `<div class="sysm">${L('Le client a ouvert WhatsApp depuis la fiche', 'The customer opened WhatsApp from the item page')} · ${ago(m.created_at)}</div>`
          : `<div class="bub ${m.sender === 'shop' ? 'me' : 'them'}">${esc(m.body).replace(/\n/g, '<br>')}<time>${ago(m.created_at)}${m.sender === 'shop' && m.read ? ` · ${L('lu', 'read')}` : ''}</time></div>`).join('')}</div>
      <form id="rf" style="display:flex;gap:8px;padding:10px;border-top:1px solid var(--line)"><textarea class="in" name="body" rows="2" style="flex:1;resize:vertical" placeholder="${L('Votre réponse… (Entrée pour envoyer)', 'Your reply… (Enter to send)')}" required></textarea><button class="btn primary">${L('Envoyer', 'Send')}</button></form>`;
    const ms = cv.querySelector('#msgs'); ms.scrollTop = ms.scrollHeight;
    const f = cv.querySelector('#rf'); f.body.value = keep;
    f.body.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
    f.onsubmit = async (e) => { e.preventDefault(); const v = f.body.value.trim(); if (!v) return; try { await api.post(`/api/shop/web/chats/${sel[0]}/${sel[1]}`, { body: v }); f.body.value = ''; await drawConv(true); drawList(); } catch (err) { showError(err); } };
  };
  await drawList(); await drawConv(true);
  const here = location.hash;
  chatPoll = setInterval(async () => { if (location.hash !== here) return clearInterval(chatPoll); try { await drawConv(false); drawList(); } catch { /* offline */ } }, 5000);
});

// ---------------- Bulk import from Excel ----------------
// The owner copies the rows of his Excel list (or a CSV file) and pastes them:
// every row becomes an article in stock and on the online store.
const IMP_COLS = [
  ['name', ['nom', 'article', 'name', 'désignation', 'designation'], 'Nom', 'Name', 'iPhone 12 64 Go – Noir'],
  ['category', ['catégorie', 'categorie', 'category', 'rayon'], 'Catégorie', 'Category', 'Smartphones'],
  ['brand', ['marque', 'brand'], 'Marque', 'Brand', 'Apple'],
  ['condition', ['état', 'etat', 'condition'], 'État', 'Condition', 'Reconditionné'],
  ['price', ['prix', 'prix de vente', 'price'], 'Prix', 'Price', '185000'],
  ['new_price', ['prix neuf', 'prix barré', 'new price'], 'Prix neuf', 'New price', '450000'],
  ['purchase', ['prix d\'achat', 'achat', 'cost'], 'Prix d\'achat', 'Cost', '120000'],
  ['qty', ['quantité', 'quantite', 'qté', 'qte', 'qty', 'stock'], 'Quantité', 'Quantity', '2'],
  ['origin', ['provenance', 'origine', 'origin'], 'Provenance', 'Origin', 'USA'],
  ['warranty', ['garantie', 'warranty'], 'Garantie (mois)', 'Warranty (months)', '6'],
  ['barcode', ['imei', 'série', 'serie', 'code-barres', 'code barres', 'barcode'], 'IMEI', 'IMEI', ''],
  ['description', ['description', 'avis', 'notes', 'défauts', 'defauts'], 'Description', 'Description', 'Batterie 88 %, petite rayure au dos'],
];
const normTxt = (v) => String(v || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const condOf = (v) => { const t = normTxt(v); if (!t) return 'occasion'; if (/^(neuf|new)/.test(t)) return 'neuf'; if (/recond|refurb/.test(t)) return 'reconditionne'; if (/piece|part|hs|panne/.test(t)) return 'pieces'; if (/occas|used|seconde/.test(t)) return 'occasion'; return null; };
const numOf = (v) => { const t = String(v ?? '').replace(/[\s\u00a0\u202f]|fcfa|xaf/gi, '').replace(',', '.'); return t === '' ? 0 : Number(t); };
function parseTable(text) {
  const lines = text.replace(/\r/g, '').split('\n').filter((l) => l.trim());
  if (!lines.length) return [];
  const sep = lines[0].includes('\t') ? '\t' : (lines[0].split(';').length >= lines[0].split(',').length ? ';' : ',');
  const split = (l) => { const out = []; let cur = ''; let q = false; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === sep) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out.map((x) => x.trim()); };
  return lines.map(split);
}
R('/web/import', async (ctx) => {
  ctx.title(L('Importer des articles', 'Import products'));
  ctx.actions(`<a class="btn" href="#/web/items">${L('Articles en ligne', 'Online products')}</a>`);
  const cats = state.shop?.categories || [];
  const head = IMP_COLS.map((c) => L(c[2], c[3]));
  const sample = IMP_COLS.map((c) => c[4]);
  ctx.el.innerHTML = `<div class="card"><h3 style="margin-top:0">${L('Mettre tout votre stock en ligne en une fois', 'Put your whole stock online at once')}</h3>
    <ol class="muted" style="margin:0 0 12px;padding-left:20px;line-height:1.7">
      <li>${L('Téléchargez le modèle et ouvrez-le dans Excel, ou utilisez votre propre liste.', 'Download the template and open it in Excel, or use your own list.')}</li>
      <li>${L('Une ligne par article : nom, catégorie, marque, état, prix, quantité…', 'One row per product: name, category, brand, condition, price, quantity…')}</li>
      <li>${L('Sélectionnez les lignes dans Excel (avec les titres), copiez, collez ci-dessous.', 'Select the rows in Excel (with the headings), copy, and paste below.')}</li></ol>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn" id="tpl" type="button">${icon('download')}${L('Télécharger le modèle Excel', 'Download the Excel template')}</button>
      <label class="btn">${icon('plus')}${L('Ouvrir un fichier CSV', 'Open a CSV file')}<input type="file" accept=".csv,.txt,text/csv" id="csvf" hidden></label>
      <button class="btn" id="ex" type="button">${L('Remplir avec un exemple', 'Fill with an example')}</button></div>
    <textarea id="paste" rows="8" style="width:100%;font-family:ui-monospace,monospace;font-size:13px" placeholder="${esc(head.join('\t'))}"></textarea>
    <p class="muted sm">${L('Colonnes reconnues', 'Recognised columns')} : ${head.map(esc).join(', ')}. ${L('État : Neuf, Reconditionné, Occasion ou Pour pièces. Les photos et les défauts s\'ajoutent ensuite sur chaque fiche.', 'Condition: New, Refurbished, Used or For parts. Photos and defects are added afterwards on each product card.')}</p></div>
    <div id="prev"></div>`;
  const ta = ctx.el.querySelector('#paste'); const prev = ctx.el.querySelector('#prev');
  let rows = [];
  const draw = () => {
    const t = parseTable(ta.value);
    if (t.length < 2) { prev.innerHTML = ''; rows = []; return; }
    const hdr = t[0].map(normTxt);
    const idx = Object.fromEntries(IMP_COLS.map(([k, names]) => [k, hdr.findIndex((h) => names.some((n) => h === normTxt(n) || h.startsWith(normTxt(n))))]));
    if (idx.name < 0 || idx.price < 0) { prev.innerHTML = `<div class="card" style="border-color:var(--red)"><b>${L('Il manque la ligne de titres avec au moins « Nom » et « Prix ».', 'The heading row with at least "Name" and "Price" is missing.')}</b></div>`; rows = []; return; }
    const get = (r, k) => (idx[k] >= 0 ? r[idx[k]] || '' : '');
    rows = t.slice(1).map((r, i) => {
      const catTxt = normTxt(get(r, 'category'));
      const cat = catTxt ? cats.find((c) => normTxt(c.name) === catTxt) || cats.find((c) => normTxt(c.name).startsWith(catTxt) || catTxt.startsWith(normTxt(c.name).slice(0, 5))) : null;
      const o = { line: i + 2, name: get(r, 'name'), cat, catTxt: get(r, 'category'), brand: get(r, 'brand'), condition: condOf(get(r, 'condition')), condTxt: get(r, 'condition'),
        price: numOf(get(r, 'price')), new_price: numOf(get(r, 'new_price')), purchase: numOf(get(r, 'purchase')), qty: get(r, 'qty') === '' ? 1 : numOf(get(r, 'qty')),
        origin: get(r, 'origin'), warranty: get(r, 'warranty') === '' ? 3 : numOf(get(r, 'warranty')), barcode: get(r, 'barcode'), description: get(r, 'description') };
      o.err = !o.name ? L('nom vide', 'no name') : !(o.price > 0) ? L('prix manquant', 'no price') : !o.condition ? L(`état « ${o.condTxt} » inconnu`, `unknown condition "${o.condTxt}"`) : [o.qty, o.warranty, o.new_price, o.purchase].some(Number.isNaN) ? L('nombre illisible', 'unreadable number') : '';
      o.warn = !o.err && o.catTxt && !o.cat ? L(`catégorie « ${o.catTxt} » inconnue : sans catégorie`, `unknown category "${o.catTxt}": none`) : '';
      return o;
    });
    const ok = rows.filter((r) => !r.err).length;
    prev.innerHTML = `<div class="card"><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><b>${ok} ${L('article(s) prêt(s)', 'product(s) ready')}</b>${rows.length - ok ? `<span class="pill bad">${rows.length - ok} ${L('ligne(s) à corriger', 'row(s) to fix')}</span>` : ''}
      <span style="margin-left:auto"></span><label class="check"><input type="checkbox" id="pub" checked> ${L('Mettre en ligne tout de suite', 'Put online right away')}</label>
      <button class="btn primary" id="go" ${ok ? '' : 'disabled'}>${icon('download')}${L(`Importer ${ok} article(s)`, `Import ${ok} product(s)`)}</button></div>
      ${table({ columns: [
        { label: L('Ligne', 'Row'), render: (r) => r.line }, { label: L('Nom', 'Name'), render: (r) => esc(r.name) },
        { label: L('Catégorie', 'Category'), hideM: true, render: (r) => (r.cat ? esc(r.cat.name) : `<span class="muted">${esc(r.catTxt || '—')}</span>`) },
        { label: L('État', 'Condition'), render: (r) => esc(r.condition ? condName(r.condition) : r.condTxt) },
        { label: L('Prix', 'Price'), cls: 'num', render: (r) => money(r.price) }, { label: L('Qté', 'Qty'), cls: 'num', render: (r) => num(r.qty) },
        { label: '', render: (r) => (r.err ? `<span class="pill bad">${esc(r.err)}</span>` : r.warn ? `<span class="pill warn">${esc(r.warn)}</span>` : '<span class="pill ok">OK</span>') }], rows })}</div>`;
    prev.querySelector('#go').onclick = run;
  };
  const run = async () => {
    const todo = rows.filter((r) => !r.err); const btn = prev.querySelector('#go'); btn.disabled = true;
    const pub = prev.querySelector('#pub').checked;
    let store = null; try { store = (await api.get('/api/shop/web/settings')).store_id; } catch { /* no stock */ }
    let done = 0; const fails = [];
    for (const r of todo) {
      btn.textContent = `${L('Import', 'Importing')} ${done + 1} / ${todo.length}…`;
      try {
        const created = await api.post('/api/shop/items', { name: r.name, category_id: r.cat?.id || null, retail_price: r.price, purchase_price: r.purchase || 0, barcode: r.barcode || undefined, generate_barcode: !r.barcode, unit: 'u', min_stock: 0 });
        if (r.qty > 0 && store) await api.post('/api/shop/stock/adjust', { store_id: store, product_id: created.id, kind: 'receipt', qty: r.qty, unit_cost: r.purchase || 0, note: L('Import Excel', 'Excel import') });
        await api.put(`/api/shop/web/items/${created.id}`, { published: pub, featured: false, brand: r.brand, condition: r.condition, grade: ['occasion', 'reconditionne'].includes(r.condition) ? 'tres_bon' : '', defects: [], defects_note: '', origin: r.origin, warranty_months: r.warranty || 0, new_price: r.new_price || 0, description: r.description, description_en: '', specs: [], photos: [] });
        done++;
      } catch (err) { fails.push(`${L('ligne', 'row')} ${r.line} (${r.name}) : ${err.message}`); }
    }
    resetCatalog?.();
    toast(L(`${done} article(s) importé(s)`, `${done} product(s) imported`), done ? 'ok' : 'bad');
    if (fails.length) prev.insertAdjacentHTML('afterbegin', `<div class="card" style="border-color:var(--red)"><b>${L('Non importés', 'Not imported')}</b><br>${fails.map(esc).join('<br>')}</div>`);
    else location.hash = '#/web/items?f=nophoto';
  };
  ta.addEventListener('input', draw);
  ctx.el.querySelector('#ex').onclick = () => {
    ta.value = [head, ['Imprimante HP LaserJet Pro M404dn', 'Imprimantes et scanners', 'HP', 'Reconditionné', '145000', '320000', '95000', '3', 'USA', '6', '', 'Recto-verso, réseau, toner 70 %'],
      ['Routeur TP-Link Archer AX55', 'Routeurs et modems', 'TP-Link', 'Neuf', '48000', '', '30000', '5', 'Europe', '12', '', 'Wi-Fi 6, dans sa boîte'],
      ['Dell OptiPlex 7070 i7', 'Ordinateurs de bureau', 'Dell', 'Occasion', '175000', '650000', '110000', '2', 'USA', '3', '', '16 Go, SSD 512 Go'],
      ['MacBook Air 2017 (carte mère HS)', 'Ordinateurs portables', 'Apple', 'Pour pièces', '45000', '', '20000', '1', 'Europe', '0', '', 'Ne démarre pas, écran et clavier bons']].map((r) => r.join('\t')).join('\n');
    draw();
  };
  ctx.el.querySelector('#tpl').onclick = () => {
    const csv = '\ufeff' + [head, sample].map((r) => r.map((c) => (/[;"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'modele-articles.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  ctx.el.querySelector('#csvf').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; ta.value = (await f.text()).replace(/^\ufeff/, ''); draw(); };
});

// ---------------- Settings ----------------
// ---------------- Reviews, questions and price offers ----------------
const reload = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
const starsTxt = (n) => '★'.repeat(n || 0) + '☆'.repeat(5 - (n || 0));
const OFS = { pending: ['warn', 'À décider', 'To decide'], accepted: ['ok', 'Acceptée', 'Accepted'], refused: ['bad', 'Refusée', 'Declined'], used: ['ok', 'Achetée', 'Bought'] };
R('/web/messages', async (ctx) => {
  ctx.title(L('Avis, questions et offres', 'Reviews, questions & offers'));
  ctx.actions(`<a class="btn" href="#boutique">${icon('eye')}<span class="hide-m">${L('Voir la boutique', 'View store')}</span></a>`);
  const kind = ctx.query.kind ?? 'todo';
  const api_kind = kind === 'todo' ? 'offer_pending' : kind;
  let { rows, counts } = await api.get(`/api/shop/web/reviews${qs({ kind: api_kind === 'all' ? '' : api_kind })}`);
  if (kind === 'todo') rows = rows.concat((await api.get('/api/shop/web/reviews?kind=unanswered')).rows);
  const tabs = [['todo', L('À traiter', 'To handle'), (counts.offers || 0) + (counts.questions || 0)], ['offer', L('Offres de prix', 'Price offers')], ['question', L('Questions', 'Questions')], ['review', L('Avis', 'Reviews'), counts.reviews], ['all', L('Tout', 'All')]];
  const canAccept = ['owner', 'admin', 'manager'].includes(state.me.user.role);
  const card = (x) => {
    const head = x.kind === 'review' ? `<span style="color:#f5a524;letter-spacing:1px">${starsTxt(x.rating)}</span> <span class="pill">${L('Avis', 'Review')}</span>`
      : x.kind === 'offer' ? `<span class="pill ${OFS[x.offer_status]?.[0] || ''}">${esc(L(OFS[x.offer_status]?.[1], OFS[x.offer_status]?.[2]))}</span> <b>${L('Offre', 'Offer')} ${money(x.offer_price)}</b> <span class="muted sm">${L('prix affiché', 'listed')} ${money(x.price)} · ${L('écart', 'gap')} −${Math.round((1 - x.offer_price / x.price) * 100)} %</span>`
        : `<span class="pill info">${L('Question', 'Question')}</span>`;
    return `<div class="card" data-id="${x.id}" style="margin-bottom:12px;${x.hidden ? 'opacity:.55' : ''}">
      <div class="row between" style="gap:8px;flex-wrap:wrap"><div>${head}</div><span class="muted sm">${when(x.created_at)}</span></div>
      <div style="margin:6px 0 2px"><a href="#boutique/a/${x.product_id}"><b>${esc(x.product)}</b></a></div>
      <div class="sm"><b>${esc(x.author)}</b>${x.verified ? ` · <span style="color:var(--green-d, #0f8a5f)">${L('achat vérifié', 'verified purchase')}</span>` : ''}${x.phone ? ` · <a href="https://wa.me/${wa(x.phone)}" target="_blank" rel="noopener">${esc(x.phone)}</a>` : ''}${x.hidden ? ` · <b>${L('masqué', 'hidden')}</b>` : ''}</div>
      ${x.body ? `<p style="margin:8px 0">${esc(x.body)}</p>` : ''}
      ${x.reply ? `<div class="sm" style="background:var(--bg, #f3f4f6);border-left:3px solid var(--blue, #2155d6);padding:8px 10px;border-radius:8px;margin:6px 0"><b>${L('Votre réponse', 'Your reply')} :</b> ${esc(x.reply)}</div>` : ''}
      <form class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap" data-f="${x.id}"><input class="in" name="reply" style="flex:1;min-width:220px" placeholder="${x.kind === 'offer' && x.offer_status === 'pending' ? L('Message au client (facultatif)', 'Message to the customer (optional)') : L('Répondre publiquement…', 'Reply publicly…')}">
        ${x.kind === 'offer' && x.offer_status === 'pending' ? `${canAccept ? `<button class="btn primary sm" data-act="accepted">${L('Accepter', 'Accept')} ${money(x.offer_price)}</button>` : ''}<button class="btn sm" data-act="refused">${L('Refuser', 'Decline')}</button>` : `<button class="btn sm primary" data-act="reply">${L('Répondre', 'Reply')}</button>`}
        <button class="btn ghost sm" type="button" data-hide="${x.hidden ? 0 : 1}">${x.hidden ? L('Afficher', 'Show') : L('Masquer', 'Hide')}</button></form></div>`;
  };
  ctx.el.innerHTML = `<p class="muted" style="margin-top:0">${L('Les clients connectés laissent des avis (seulement s\'ils ont acheté), posent des questions et font des offres de prix sur les articles d\'occasion. Une offre acceptée réserve ce prix au client dans son panier.', 'Signed-in customers leave reviews (only after buying), ask questions and make price offers on used items. An accepted offer reserves that price for the customer in their cart.')}</p>
    <div class="filters"><div class="tabs">${tabs.map(([k, l, n]) => `<a href="#/web/messages${qs({ kind: k })}" class="${kind === k ? 'on' : ''}">${esc(l)}${n ? ` (${n})` : ''}</a>`).join('')}</div></div>
    <div style="max-width:860px">${rows.map(card).join('') || `<div class="tbl-wrap"><div class="empty"><b>${L('Rien à traiter', 'Nothing to handle')}</b>${L('Les nouvelles offres et questions des clients arrivent ici, avec une alerte.', 'New customer offers and questions arrive here, with an alert.')}</div></div>`}</div>`;
  ctx.el.querySelectorAll('form[data-f]').forEach((f) => {
    let act = 'reply';
    f.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => { act = b.dataset.act; }));
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const reply = f.reply.value.trim();
      if (act === 'reply' && !reply) return toast(L('Écrivez votre réponse', 'Write your reply'));
      try { await api.post(`/api/shop/web/reviews/${f.dataset.f}`, act === 'reply' ? { reply } : { offer_status: act, reply }); toast(act === 'accepted' ? L('Offre acceptée : le client voit son prix', 'Offer accepted: the customer sees their price') : act === 'refused' ? L('Offre refusée', 'Offer declined') : L('Réponse publiée', 'Reply posted')); reload(); }
      catch (err) { showError(err); }
    });
    f.querySelector('[data-hide]').addEventListener('click', async (e) => { try { await api.post(`/api/shop/web/reviews/${f.dataset.f}`, { hidden: e.currentTarget.dataset.hide === '1' }); reload(); } catch (err) { showError(err); } });
  });
}, true);

// ---------------- Online promotions: deal of the day, promo codes, flash sales ----------------
R('/web/promos', async (ctx) => {
  ctx.title(L('Promotions en ligne', 'Online promotions'));
  const [s, codes, items, promos] = await Promise.all([api.get('/api/shop/web/settings'), api.get('/api/shop/web/codes'), api.get('/api/shop/web/items'), api.get('/api/shop/promos').catch(() => [])]);
  const online = items.filter((i) => i.published);
  const deal = s.deal_product_id && s.deal_ends_at > new Date().toISOString() ? items.find((i) => i.id === s.deal_product_id) : null;
  const today = new Date().toISOString().slice(0, 10);
  const flash = promos.filter((p) => p.active && p.end_date && p.end_date >= today);
  ctx.el.innerHTML = `<div class="grid2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:16px;align-items:start">
    <div class="card"><h3 style="margin-top:0">${icon('star')} ${L('Prix du jour', 'Deal of the day')}</h3>
      <p class="muted sm">${L('Un article à prix cassé en grand sur la page d\'accueil, avec un compte à rebours.', 'One item at a knock-down price, big on the home page, with a countdown.')}</p>
      ${deal ? `<div class="card" style="background:#fff7ed;border-color:#fdba74;margin-bottom:12px"><b>${esc(deal.name)}</b><br>${money(s.deal_price)} <s class="muted">${money(deal.price)}</s><br><span class="sm">${L('Se termine le', 'Ends')} ${when(s.deal_ends_at)}</span>
        <div style="margin-top:8px"><button class="btn sm" id="stopdeal">${L('Arrêter', 'Stop')}</button></div></div>` : `<p><b>${L('Aucun prix du jour en cours.', 'No deal of the day running.')}</b></p>`}
      <form id="fdeal" class="form">${field({ name: 'product_id', label: L('Article', 'Item'), type: 'select', options: online.map((i) => [i.id, `${i.name} · ${num(i.price)} F`]), value: s.deal_product_id || '' })}
        <div class="f2" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${field({ name: 'price', label: L('Prix du jour (FCFA)', 'Deal price (FCFA)'), type: 'number', min: 1, required: true })}${field({ name: 'hours', label: L('Durée (heures)', 'Duration (hours)'), type: 'number', min: 1, value: 24 })}</div>
        <button class="btn primary">${L('Lancer le prix du jour', 'Start the deal')}</button></form></div>
    <div class="card"><div class="row between"><h3 style="margin:0">${icon('tag')} ${L('Codes promo', 'Promo codes')}</h3><button class="btn sm primary" id="newcode">${icon('plus')}${L('Nouveau code', 'New code')}</button></div>
      <p class="muted sm">${L('Le client tape le code dans son panier. Partagez-le sur WhatsApp, Facebook ou en boutique.', 'Customers type the code in their cart. Share it on WhatsApp, Facebook or in store.')}</p>
      ${table({ rows: codes, columns: [
        { label: 'Code', render: (c) => `<b class="mono">${esc(c.code)}</b><div class="muted sm">${esc(c.label || '')}</div>` },
        { label: L('Remise', 'Discount'), render: (c) => `${c.kind === 'percent' ? `${c.value} %` : money(c.value)}${c.min_total ? `<div class="muted sm">${L('dès', 'from')} ${money(c.min_total)}</div>` : ''}` },
        { label: L('Utilisé', 'Used'), cls: 'r num', render: (c) => `${c.uses || 0}${c.max_uses ? ` / ${c.max_uses}` : ''}` },
        { label: '', cls: 'r', render: (c) => `<button class="btn ghost sm" data-code="${c.id}" data-on="${c.active ? 0 : 1}">${c.active ? L('Désactiver', 'Turn off') : L('Activer', 'Turn on')}</button>` }],
        empty: `<b>${L('Aucun code', 'No codes')}</b>` })}</div>
    <div class="card"><div class="row between"><h3 style="margin:0">${icon('percent')} ${L('Ventes flash', 'Flash sales')}</h3><a class="btn sm" href="#/shop/promos">${L('Gérer', 'Manage')}</a></div>
      <p class="muted sm">${L('Les promotions de la caisse avec une date de fin apparaissent en ligne comme ventes flash, avec le prix barré et un compte à rebours. Même prix en boutique et en ligne.', 'Till promotions with an end date show online as flash sales, with the old price struck through and a countdown. Same price in store and online.')}</p>
      ${table({ rows: flash, columns: [{ label: L('Promotion', 'Promotion'), render: (p) => `<b>${esc(p.product_name || p.category_name || p.name)}</b><div class="muted sm">${esc(p.name)}</div>` }, { label: L('Remise', 'Discount'), render: (p) => (p.kind === 'percent' ? `−${p.value} %` : money(p.value)) }, { label: L('Fin', 'Ends'), render: (p) => esc(p.end_date.split('-').reverse().join('/')) }],
        empty: `<b>${L('Aucune vente flash en cours', 'No flash sale running')}</b>${L('Créez une promotion avec une date de fin.', 'Create a promotion with an end date.')}` })}</div></div>`;
  ctx.el.querySelector('#fdeal').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    try { await api.put('/api/shop/web/deal', { product_id: Number(f.product_id.value), price: Number(f.price.value), hours: Number(f.hours.value) || 24 }); toast(L('Prix du jour lancé', 'Deal started')); reload(); } catch (err) { showError(err); }
  });
  ctx.el.querySelector('#stopdeal')?.addEventListener('click', async () => { try { await api.put('/api/shop/web/deal', { product_id: null }); reload(); } catch (err) { showError(err); } });
  ctx.el.querySelectorAll('[data-code]').forEach((b) => b.addEventListener('click', async () => { try { await api.put(`/api/shop/web/codes/${b.dataset.code}`, { active: b.dataset.on === '1' }); reload(); } catch (err) { showError(err); } }));
  ctx.el.querySelector('#newcode').addEventListener('click', async () => {
    const ok = await dialog({ title: L('Nouveau code promo', 'New promo code'), body: `<div class="form">${field({ name: 'code', label: 'Code', required: true, placeholder: 'NOEL10' })}${field({ name: 'label', label: L('Description', 'Description'), placeholder: L('Fêtes : 10 % dès 100 000 FCFA', 'Holidays: 10% from 100,000 FCFA') })}
      ${field({ name: 'kind', label: L('Type', 'Type'), type: 'select', options: [['percent', L('Pourcentage', 'Percentage')], ['amount', L('Montant fixe (FCFA)', 'Fixed amount (FCFA)')]] })}${field({ name: 'value', label: L('Valeur', 'Value'), type: 'number', min: 1, required: true })}
      ${field({ name: 'min_total', label: L('Panier minimum (FCFA)', 'Minimum cart (FCFA)'), type: 'number', min: 0 })}${field({ name: 'ends_on', label: L('Valable jusqu\'au', 'Valid until'), type: 'date' })}${field({ name: 'max_uses', label: L('Nombre d\'utilisations max (0 = illimité)', 'Max uses (0 = unlimited)'), type: 'number', min: 0 })}</div>`,
      onSubmit: (v) => api.post('/api/shop/web/codes', v) });
    if (ok) { toast(L('Code créé', 'Code created')); reload(); }
  });
});
R('/web/settings', async (ctx) => {
  ctx.title(L('Réglages de la boutique en ligne', 'Online store settings'));
  const s = await api.get('/api/shop/web/settings');
  const stores = state.shop.stores.filter((x) => x.active);
  ctx.el.innerHTML = `<div class="card" style="max-width:820px"><form id="f" class="form f2">
    ${field({ name: 'enabled', label: L('Boutique en ligne ouverte', 'Online store open'), type: 'checkbox', value: s.enabled })}${field({ name: 'cod', label: L('Accepter le paiement à la livraison', 'Accept payment on delivery'), type: 'checkbox', value: s.cod })}
    ${field({ name: 'tagline', label: L('Accroche (en haut de la boutique)', 'Headline'), value: s.tagline, span: true })}
    ${field({ name: 'tagline_en', label: L('Accroche en anglais', 'Headline in English'), value: s.tagline_en, span: true })}
    ${field({ name: 'about', label: L('Présentation (pied de page)', 'About'), type: 'textarea', value: s.about, span: true })}
    ${field({ name: 'about_en', label: L('Présentation en anglais', 'About in English'), type: 'textarea', value: s.about_en, span: true })}
    ${field({ name: 'store_id', label: L('Stock utilisé pour la vente en ligne', 'Stock location for online sales'), type: 'select', options: stores.map((x) => [x.id, x.name]), value: s.store_id })}
    ${field({ name: 'whatsapp', label: 'WhatsApp', value: s.whatsapp, placeholder: '237 6XX XX XX XX' })}
    ${field({ name: 'pickup_address', label: L('Adresse de retrait', 'Pickup address'), value: s.pickup_address, span: true })}
    ${field({ name: 'hours', label: L('Horaires', 'Opening hours'), value: s.hours })}${field({ name: 'hours_en', label: L('Horaires en anglais', 'Opening hours in English'), value: s.hours_en })}${field({ name: 'city', label: L('Ville', 'City'), value: s.city })}
    ${field({ name: 'delivery_fee_city', label: L('Livraison dans Douala, prix unique (FCFA)', 'Delivery in Douala, one price (FCFA)'), type: 'number', min: 0, value: s.delivery_fee_city })}
    <h3 style="grid-column:1/-1;margin:10px 0 0">${L('Paiement Mobile Money', 'Mobile Money payment')}</h3>
    ${field({ name: 'pay_mode', label: L('Comment les clients paient', 'How customers pay'), type: 'select', span: true, value: s.pay_mode, options: [['manual', L('Sur mes numéros marchands MTN et Orange, je confirme chaque paiement', 'To my MTN and Orange merchant numbers, I confirm each payment')], ['api', L('Demande de paiement automatique (clés API MTN / Orange ou Campay)', 'Automatic payment request (MTN / Orange or Campay API keys)')]] })}
    ${field({ name: 'mtn_merchant', label: L('Numéro ou code marchand MTN MoMo', 'MTN MoMo merchant number or code'), value: s.mtn_merchant, placeholder: '6XX XX XX XX' })}${field({ name: 'om_merchant', label: L('Numéro ou code marchand Orange Money', 'Orange Money merchant number or code'), value: s.om_merchant, placeholder: '6XX XX XX XX' })}
    ${field({ name: 'merchant_name', label: L('Nom affiché au client quand il paie', 'Name the customer sees when paying'), value: s.merchant_name, span: true, hint: L('Le client vérifie ce nom avant de valider. Laissez un numéro vide pour ne pas proposer cet opérateur.', 'The customer checks this name before confirming. Leave a number empty to hide that operator.') })}
    <div style="grid-column:1/-1" class="row between"><a href="#boutique">${L('Ouvrir la boutique en ligne', 'Open the online store')}</a><button class="btn primary">${L('Enregistrer', 'Save')}</button></div></form></div>`;
  ctx.el.querySelector('#f').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target;
    try { await api.put('/api/shop/web/settings', { enabled: f.enabled.checked, cod: f.cod.checked, tagline: f.tagline.value, about: f.about.value, tagline_en: f.tagline_en.value, about_en: f.about_en.value, hours_en: f.hours_en.value, store_id: f.store_id.value, whatsapp: f.whatsapp.value, pickup_address: f.pickup_address.value, hours: f.hours.value, city: f.city.value, delivery_fee_city: f.delivery_fee_city.value, pay_mode: f.pay_mode.value, mtn_merchant: f.mtn_merchant.value, om_merchant: f.om_merchant.value, merchant_name: f.merchant_name.value }); toast(L('Réglages enregistrés', 'Settings saved'), 'ok'); }
    catch (err) { showError(err); }
  });
});
