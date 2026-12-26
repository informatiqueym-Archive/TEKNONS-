// Voice call over the internet (WebRTC), used by the online store (customer calls
// the shop about an article) and by the back office (the shop answers). Only data
// is used: no SIM, no phone credit. The server passes the two connection
// descriptions; the voice goes directly between the devices, or through the TURN
// relay set at installation when the mobile network blocks direct links.

const CSS = `.vc{position:fixed;inset:0;z-index:200;background:rgba(2,6,23,.88);display:grid;place-items:center;padding:16px;font:15px/1.4 system-ui,-apple-system,sans-serif}
.vc-box{width:min(380px,100%);background:#0f172a;color:#fff;border-radius:24px;padding:28px 22px 22px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.5)}
.vc-box img{width:96px;height:96px;border-radius:20px;object-fit:cover;background:#1e293b;display:block;margin:0 auto 14px}
.vc-box h3{margin:0;font-size:19px;line-height:1.25}.vc-box p{margin:4px 0 0;color:#94a3b8}.vc-st{margin:16px 0 4px;font-size:16px;color:#e2e8f0}.vc-t{font-variant-numeric:tabular-nums;color:#94a3b8;min-height:20px}
.vc-btns{display:flex;justify-content:center;gap:22px;margin-top:22px}.vc-btns button{width:64px;height:64px;border-radius:50%;border:0;display:grid;place-items:center;cursor:pointer;color:#fff;background:#334155}
.vc-btns button svg{width:28px;height:28px}.vc-btns .end{background:#dc2626}.vc-btns .ok{background:#16a34a}.vc-btns .on{background:#f8fafc;color:#0f172a}.vc-btns small{display:block;font-size:12px;color:#94a3b8;margin-top:6px}
.vc-pulse img{animation:vcp 1.4s ease-in-out infinite}@keyframes vcp{50%{box-shadow:0 0 0 14px rgba(255,214,10,.18)}}`;
const ICON = {
  end: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 9c-1.6 0-3.2.3-4.6.8v3.1c0 .4-.2.7-.6.9-1 .5-1.9 1.1-2.6 1.8-.2.2-.4.3-.7.3s-.5-.1-.7-.3L.3 13.1A1 1 0 0 1 0 12.4c0-.3.1-.5.3-.7C3.4 8.8 7.5 7 12 7s8.6 1.8 11.7 4.7c.2.2.3.4.3.7s-.1.5-.3.7l-2.5 2.5c-.2.2-.4.3-.7.3s-.5-.1-.7-.3c-.8-.7-1.6-1.3-2.6-1.8-.3-.2-.6-.5-.6-.9V9.8C15.2 9.3 13.6 9 12 9z"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 15a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v7a3 3 0 0 0 3 3zM19 11a7 7 0 0 1-14 0M12 18v3"/></svg>',
  spk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function gathered(pc, ms = 3500) {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((ok) => { const t = setTimeout(ok, ms); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
}

/**
 * Opens the call screen.
 * opts: { role: 'caller'|'callee', title, sub, photo, iceServers, L(fr,en),
 *         offer (callee), send(desc) → Promise (caller: posts the offer and resolves the call id; callee: posts the answer),
 *         status() → Promise<{status, answer}>, hangup(decline) → Promise }
 */
export function voiceCall(opts) {
  const L = opts.L || ((fr) => fr);
  if (!document.getElementById('vc-css')) { const st = document.createElement('style'); st.id = 'vc-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.className = 'vc'; el.setAttribute('role', 'dialog');
  el.innerHTML = `<div class="vc-box vc-pulse">${opts.photo ? `<img src="${esc(opts.photo)}" alt="">` : ''}<h3>${esc(opts.title)}</h3><p>${esc(opts.sub || '')}</p>
    <div class="vc-st" id="vc-st"></div><div class="vc-t" id="vc-t"></div><audio id="vc-a" autoplay playsinline></audio>
    <div class="vc-btns">${opts.role === 'callee' && !opts.autoAnswer ? `<div><button class="end" data-x="decline" aria-label="${L('Refuser', 'Decline')}">${ICON.end}</button><small>${L('Refuser', 'Decline')}</small></div><div><button class="ok" data-x="answer" aria-label="${L('Répondre', 'Answer')}">${ICON.ok}</button><small>${L('Répondre', 'Answer')}</small></div>`
      : `<div><button data-x="mute" aria-label="${L('Couper le micro', 'Mute')}">${ICON.mic}</button><small>${L('Micro', 'Mic')}</small></div><div><button class="end" data-x="end" aria-label="${L('Raccrocher', 'Hang up')}">${ICON.end}</button><small>${L('Raccrocher', 'Hang up')}</small></div>`}</div></div>`;
  document.body.appendChild(el);
  const stEl = el.querySelector('#vc-st'); const tEl = el.querySelector('#vc-t');
  const say = (t) => { stEl.textContent = t; };
  let pc = null; let stream = null; let poll = null; let tick = null; let done = false; let started = 0;
  const close = (msg) => {
    if (done) return; done = true; clearInterval(poll); clearInterval(tick);
    try { stream?.getTracks().forEach((t) => t.stop()); } catch {} try { pc?.close(); } catch {}
    if (msg) { say(msg); el.querySelector('.vc-btns').innerHTML = ''; el.querySelector('.vc-box').classList.remove('vc-pulse'); setTimeout(() => el.remove(), 1800); } else el.remove();
    opts.onClose?.();
  };
  const live = () => { el.querySelector('.vc-box').classList.remove('vc-pulse'); say(L('En communication', 'Connected')); started = Date.now(); clearInterval(tick);
    tick = setInterval(() => { const s = Math.floor((Date.now() - started) / 1000); tEl.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }, 1000); };
  const media = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) throw new Error(L('Ce navigateur ne permet pas les appels. Utilisez Chrome à jour.', 'This browser cannot make calls. Use an up-to-date Chrome.'));
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch { throw new Error(L('Autorisez le micro pour appeler.', 'Allow the microphone to call.')); }
    pc = new RTCPeerConnection({ iceServers: opts.iceServers || [] });
    stream.getTracks().forEach((t) => pc.addTrack(t, stream));
    pc.ontrack = (e) => { const a = el.querySelector('#vc-a'); a.srcObject = e.streams[0]; a.play?.().catch(() => {}); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'connected') live(); if (['failed'].includes(pc.connectionState)) { opts.hangup?.().catch(() => {}); close(L('Connexion perdue', 'Connection lost')); } };
  };
  const watch = () => { poll = setInterval(async () => {
    let s; try { s = await opts.status(); } catch { return; }
    if (['ended', 'missed', 'declined'].includes(s.status)) return close(s.status === 'declined' ? L('La boutique est occupée, réessayez ou écrivez-lui', 'The shop is busy, try again or send a message') : s.status === 'missed' ? L('Pas de réponse. La boutique vous rappelle.', 'No answer. The shop will call you back.') : L('Appel terminé', 'Call ended'));
    if (opts.role === 'caller' && s.answer && pc && !pc.currentRemoteDescription) { try { await pc.setRemoteDescription(s.answer); say(L('Connexion…', 'Connecting…')); } catch {} }
  }, 1500); };
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
    if (x === 'end' || x === 'decline') { opts.hangup?.(x === 'decline').catch(() => {}); return close(L('Appel terminé', 'Call ended')); }
    if (x === 'mute') { const t = stream?.getAudioTracks()[0]; if (t) { t.enabled = !t.enabled; b.classList.toggle('on', !t.enabled); } }
    if (x === 'answer') answer();
  });
  const answer = async () => {
    el.querySelector('.vc-btns').innerHTML = `<div><button data-x="mute">${ICON.mic}</button><small>${L('Micro', 'Mic')}</small></div><div><button class="end" data-x="end">${ICON.end}</button><small>${L('Raccrocher', 'Hang up')}</small></div>`;
    say(L('Connexion…', 'Connecting…'));
    try {
      await media(); await pc.setRemoteDescription(opts.offer);
      await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
      await opts.send(pc.localDescription); watch();
    } catch (err) { opts.hangup?.().catch(() => {}); close(err.message); }
  };
  (async () => {
    if (opts.role === 'callee') { say(L('Appel entrant…', 'Incoming call…')); if (opts.autoAnswer) answer(); return; }
    say(L('Préparation de l\'appel…', 'Preparing the call…'));
    try {
      await media(); await pc.setLocalDescription(await pc.createOffer({ offerToReceiveAudio: true })); await gathered(pc);
      await opts.send(pc.localDescription); say(L('Ça sonne à la boutique…', 'Ringing at the shop…')); watch();
    } catch (err) { close(err.message); }
  })();
  return { close };
}
