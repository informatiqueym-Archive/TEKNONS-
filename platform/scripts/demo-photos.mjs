// Illustrations for the demo catalogue (SVG data URLs), until the shop adds its own photos.
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const wrap = (inner, bg = '#EEF2F7') => `data:image/svg+xml;base64,${b64(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><defs>
<radialGradient id="bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="${bg}"/></radialGradient>
<linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d2b64"/><stop offset=".55" stop-color="#3a1c71"/><stop offset="1" stop-color="#0f9b8e"/></linearGradient>
<linearGradient id="shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".5" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#0b1433" flood-opacity=".25"/></filter></defs>
<rect width="800" height="800" fill="url(#bg)"/><ellipse cx="400" cy="720" rx="230" ry="22" fill="#0b1433" opacity=".08"/>${inner}</svg>`)}`;

const shade = (hex, t) => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t)); return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''); };

const phoneFront = (c) => wrap(`<g filter="url(#sh)"><rect x="255" y="90" width="290" height="600" rx="46" fill="${shade(c, -0.35)}"/><rect x="263" y="98" width="274" height="584" rx="40" fill="#0a0a0a"/>
<rect x="275" y="110" width="250" height="560" rx="32" fill="url(#scr)"/><circle cx="330" cy="260" r="90" fill="#ff6a88" opacity=".35"/><circle cx="470" cy="520" r="110" fill="#2af598" opacity=".25"/>
<rect x="355" y="122" width="90" height="24" rx="12" fill="#0a0a0a"/><text x="400" y="230" font-family="Arial" font-size="54" font-weight="700" fill="#fff" text-anchor="middle">10:41</text>
<g fill="#fff" opacity=".85">${[0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => `<rect x="${300 + i * 52}" y="${420 + j * 52}" width="38" height="38" rx="10" opacity="${0.5 + ((i + j) % 3) * 0.15}"/>`).join('')).join('')}</g>
<rect x="275" y="110" width="250" height="560" rx="32" fill="url(#shine)"/></g>`);
const phoneBack = (c, cams = 3) => wrap(`<g filter="url(#sh)"><rect x="255" y="90" width="290" height="600" rx="46" fill="${c}"/><rect x="255" y="90" width="290" height="600" rx="46" fill="url(#shine)"/>
<rect x="282" y="118" width="128" height="128" rx="30" fill="${shade(c, -0.18)}"/>${[[318, 154], [374, 154], [318, 210]].slice(0, cams).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="22" fill="#111"/><circle cx="${x}" cy="${y}" r="12" fill="#26324d"/><circle cx="${x - 4}" cy="${y - 4}" r="4" fill="#9fb3d9"/>`).join('')}
<circle cx="374" cy="210" r="8" fill="#f5e6b8"/><circle cx="400" cy="400" r="26" fill="${shade(c, -0.12)}"/></g>`);
const laptop = (c, dark) => wrap(`<g filter="url(#sh)"><rect x="150" y="170" width="500" height="330" rx="18" fill="${dark ? '#1b1d22' : shade(c, -0.3)}"/><rect x="166" y="186" width="468" height="290" rx="6" fill="url(#scr)"/>
<circle cx="260" cy="280" r="80" fill="#ff6a88" opacity=".3"/><circle cx="520" cy="400" r="110" fill="#2af598" opacity=".22"/><rect x="166" y="186" width="468" height="20" fill="#000" opacity=".25"/>
<path d="M110 512 H690 L660 548 Q650 560 630 560 H170 Q150 560 140 548 Z" fill="${c}"/><rect x="110" y="500" width="580" height="16" rx="6" fill="${shade(c, 0.15)}"/><rect x="350" y="502" width="100" height="8" rx="4" fill="${shade(c, -0.2)}"/></g>`);
const tablet = (c) => wrap(`<g filter="url(#sh)"><rect x="185" y="120" width="430" height="570" rx="34" fill="${shade(c, -0.3)}"/><rect x="205" y="140" width="390" height="530" rx="16" fill="url(#scr)"/>
<circle cx="300" cy="260" r="100" fill="#ff6a88" opacity=".3"/><circle cx="500" cy="540" r="120" fill="#2af598" opacity=".22"/><text x="400" y="280" font-family="Arial" font-size="60" font-weight="700" fill="#fff" text-anchor="middle">09:30</text><circle cx="400" cy="130" r="5" fill="#222"/></g>`);
const tv = (c) => wrap(`<g filter="url(#sh)"><rect x="80" y="150" width="640" height="390" rx="10" fill="#0d0d10"/><rect x="92" y="162" width="616" height="366" rx="4" fill="url(#scr)"/>
<path d="M92 420 Q300 300 500 400 T708 330 V528 H92 Z" fill="#0f9b8e" opacity=".45"/><circle cx="560" cy="250" r="50" fill="#ffd56b" opacity=".85"/>
<path d="M330 540 L300 640 H500 L470 540 Z" fill="${c}"/><rect x="250" y="636" width="300" height="14" rx="7" fill="${shade(c, -0.2)}"/></g>`);
const consoleBox = (c, accent) => wrap(`<g filter="url(#sh)"><rect x="270" y="110" width="200" height="460" rx="40" fill="${c}"/><rect x="330" y="110" width="80" height="460" fill="${accent}"/><rect x="270" y="110" width="200" height="460" rx="40" fill="url(#shine)"/>
<path d="M430 560 Q470 520 560 520 Q650 520 680 600 Q700 660 650 670 Q620 675 600 640 L580 615 H540 L520 640 Q500 675 470 670 Q420 660 430 600 Z" fill="${shade(accent, -0.1)}"/>
<circle cx="520" cy="580" r="12" fill="${shade(c, -0.4)}"/><circle cx="610" cy="575" r="8" fill="#2f6fd6"/><circle cx="628" cy="592" r="8" fill="#e04b4b"/></g>`);
const headphones = (c) => wrap(`<g filter="url(#sh)" fill="none"><path d="M230 470 V380 Q230 190 400 190 Q570 190 570 380 V470" stroke="${shade(c, -0.25)}" stroke-width="34" stroke-linecap="round"/></g>
<g filter="url(#sh)"><rect x="180" y="400" width="120" height="200" rx="56" fill="${c}"/><rect x="500" y="400" width="120" height="200" rx="56" fill="${c}"/><rect x="205" y="425" width="70" height="150" rx="35" fill="${shade(c, -0.2)}"/><rect x="525" y="425" width="70" height="150" rx="35" fill="${shade(c, -0.2)}"/></g>`);
const earbuds = (c) => wrap(`<g filter="url(#sh)"><rect x="260" y="330" width="280" height="250" rx="90" fill="${c}"/><rect x="260" y="330" width="280" height="80" rx="40" fill="${shade(c, -0.06)}"/><line x1="260" y1="410" x2="540" y2="410" stroke="${shade(c, -0.15)}" stroke-width="4"/><circle cx="400" cy="470" r="8" fill="#5fd068"/>
<path d="M300 230 q-40 0 -40 45 q0 45 40 45 h10 v90 q0 20 16 20 q16 0 16 -20 v-130 q0 -50 -42 -50z" fill="${c}"/><path d="M500 230 q40 0 40 45 q0 45 -40 45 h-10 v90 q0 20 -16 20 q-16 0 -16 -20 v-130 q0 -50 42 -50z" fill="${c}"/></g>`);
const speaker = (c) => wrap(`<g filter="url(#sh)"><rect x="170" y="290" width="460" height="230" rx="110" fill="${c}"/><rect x="200" y="320" width="400" height="170" rx="85" fill="${shade(c, -0.18)}"/>
${Array.from({ length: 8 }, (_, i) => Array.from({ length: 22 }, (_, j) => `<circle cx="${232 + j * 16}" cy="${352 + i * 15}" r="3" fill="${shade(c, -0.4)}"/>`).join('')).join('')}<rect x="370" y="295" width="60" height="10" rx="5" fill="${shade(c, 0.3)}"/></g>`);
const watch = (c) => wrap(`<g filter="url(#sh)"><rect x="320" y="90" width="160" height="200" rx="30" fill="${shade(c, -0.15)}"/><rect x="320" y="510" width="160" height="200" rx="30" fill="${shade(c, -0.15)}"/>
<rect x="270" y="250" width="260" height="300" rx="70" fill="${shade(c, -0.35)}"/><rect x="290" y="270" width="220" height="260" rx="55" fill="#050505"/><circle cx="400" cy="400" r="78" fill="none" stroke="#ff375f" stroke-width="16"/><circle cx="400" cy="400" r="54" fill="none" stroke="#a2ff3d" stroke-width="16"/><circle cx="400" cy="400" r="30" fill="none" stroke="#3ad7ff" stroke-width="16"/><rect x="528" y="360" width="16" height="50" rx="6" fill="${shade(c, -0.2)}"/></g>`);
const charger = (c) => wrap(`<g filter="url(#sh)"><rect x="300" y="230" width="200" height="200" rx="34" fill="${c}"/><rect x="345" y="180" width="18" height="60" rx="6" fill="#bbb"/><rect x="437" y="180" width="18" height="60" rx="6" fill="#bbb"/><rect x="372" y="380" width="56" height="14" rx="6" fill="${shade(c, -0.25)}"/>
<path d="M400 430 C400 560 260 520 260 640" stroke="${c}" stroke-width="18" fill="none" stroke-linecap="round"/><rect x="236" y="630" width="48" height="70" rx="10" fill="${shade(c, -0.1)}"/></g>`);

const printer = (c) => wrap(`<g filter="url(#sh)"><rect x="250" y="170" width="300" height="150" rx="10" fill="#fafafa" stroke="#ddd" stroke-width="4"/><rect x="270" y="190" width="260" height="10" rx="5" fill="#cfd6e4"/><rect x="270" y="215" width="200" height="10" rx="5" fill="#cfd6e4"/>
<rect x="140" y="300" width="520" height="240" rx="30" fill="${c}"/><rect x="140" y="300" width="520" height="60" rx="30" fill="${shade(c, 0.12)}"/><rect x="200" y="470" width="400" height="30" rx="8" fill="${shade(c, -0.35)}"/>
<rect x="230" y="500" width="340" height="120" rx="6" fill="#fff" stroke="#e3e3e3" stroke-width="3"/><rect x="260" y="530" width="220" height="10" rx="5" fill="#2155d6" opacity=".5"/><rect x="260" y="555" width="260" height="10" rx="5" fill="#cfd6e4"/>
<rect x="540" y="385" width="90" height="46" rx="8" fill="#0d1b2a"/><circle cx="560" cy="408" r="6" fill="#2af598"/><circle cx="590" cy="408" r="6" fill="#ffd56b"/></g>`);
const mic = (c) => wrap(`<g filter="url(#sh)"><rect x="330" y="110" width="140" height="300" rx="70" fill="${shade(c, -0.25)}"/>${Array.from({ length: 9 }, (_, i) => `<line x1="342" y1="${150 + i * 26}" x2="458" y2="${150 + i * 26}" stroke="${shade(c, 0.25)}" stroke-width="5"/>`).join('')}
<rect x="330" y="110" width="140" height="300" rx="70" fill="url(#shine)"/><path d="M290 330 Q290 480 400 480 Q510 480 510 330" fill="none" stroke="${c}" stroke-width="22" stroke-linecap="round"/>
<rect x="388" y="480" width="24" height="150" fill="${c}"/><ellipse cx="400" cy="650" rx="130" ry="26" fill="${shade(c, -0.2)}"/><circle cx="400" cy="440" r="7" fill="#ff375f"/></g>`);
const desktop = (c) => wrap(`<g filter="url(#sh)"><rect x="90" y="150" width="440" height="290" rx="14" fill="#111"/><rect x="104" y="164" width="412" height="250" rx="4" fill="url(#scr)"/><circle cx="210" cy="250" r="60" fill="#ff6a88" opacity=".3"/>
<path d="M280 440 L265 540 H355 L340 440 Z" fill="${shade(c, -0.2)}"/><rect x="220" y="536" width="180" height="14" rx="7" fill="${shade(c, -0.3)}"/>
<rect x="560" y="200" width="150" height="400" rx="14" fill="${c}"/><rect x="560" y="200" width="150" height="400" rx="14" fill="url(#shine)"/><circle cx="635" cy="250" r="12" fill="#2af598"/><rect x="590" y="300" width="90" height="10" rx="5" fill="${shade(c, -0.25)}"/><rect x="590" y="325" width="90" height="10" rx="5" fill="${shade(c, -0.25)}"/>
<rect x="150" y="590" width="320" height="50" rx="10" fill="${shade(c, 0.1)}"/>${Array.from({ length: 12 }, (_, i) => `<rect x="${165 + i * 25}" y="602" width="18" height="10" rx="3" fill="${shade(c, -0.25)}"/>`).join('')}</g>`);
const projector = (c) => wrap(`<path d="M270 400 L40 180 V620 Z" fill="#fff8d6" opacity=".45"/><g filter="url(#sh)"><rect x="240" y="300" width="400" height="200" rx="40" fill="${c}"/><rect x="240" y="300" width="400" height="70" rx="35" fill="${shade(c, 0.15)}"/>
<circle cx="320" cy="400" r="70" fill="${shade(c, -0.4)}"/><circle cx="320" cy="400" r="48" fill="#0d1b2a"/><circle cx="305" cy="385" r="14" fill="#7fb2ff" opacity=".8"/>
${Array.from({ length: 6 }, (_, i) => `<rect x="${450 + i * 26}" y="410" width="12" height="60" rx="6" fill="${shade(c, -0.18)}"/>`).join('')}<rect x="270" y="500" width="30" height="24" rx="6" fill="#333"/><rect x="580" y="500" width="30" height="24" rx="6" fill="#333"/></g>`);
const monitor = (c) => wrap(`<g filter="url(#sh)"><rect x="80" y="150" width="640" height="380" rx="16" fill="#111"/><rect x="94" y="164" width="612" height="340" rx="4" fill="url(#scr)"/><rect x="94" y="164" width="612" height="24" fill="#000" opacity=".25"/>
<rect x="130" y="220" width="250" height="150" rx="8" fill="#fff" opacity=".15"/><rect x="410" y="220" width="250" height="250" rx="8" fill="#fff" opacity=".1"/><path d="M370 530 L355 620 H445 L430 530 Z" fill="${c}"/><rect x="270" y="616" width="260" height="16" rx="8" fill="${shade(c, -0.2)}"/></g>`);
const cinema = (c) => wrap(`<g filter="url(#sh)"><rect x="80" y="430" width="640" height="90" rx="40" fill="${c}"/>${Array.from({ length: 4 }, (_, i) => Array.from({ length: 40 }, (_, j) => `<circle cx="${120 + j * 14}" cy="${455 + i * 13}" r="2.5" fill="${shade(c, -0.4)}"/>`).join('')).join('')}
<rect x="300" y="160" width="200" height="240" rx="30" fill="${shade(c, -0.1)}"/><circle cx="400" cy="300" r="70" fill="${shade(c, -0.4)}"/><circle cx="400" cy="300" r="34" fill="${shade(c, 0.1)}"/><circle cx="400" cy="210" r="18" fill="${shade(c, -0.4)}"/>
<rect x="110" y="250" width="110" height="150" rx="20" fill="${shade(c, -0.1)}"/><circle cx="165" cy="330" r="34" fill="${shade(c, -0.4)}"/><rect x="580" y="250" width="110" height="150" rx="20" fill="${shade(c, -0.1)}"/><circle cx="635" cy="330" r="34" fill="${shade(c, -0.4)}"/></g>`);
const router = (c, antennas = 4) => wrap(`<g filter="url(#sh)">${Array.from({ length: antennas }, (_, i) => { const x = 200 + i * (400 / Math.max(1, antennas - 1)); return `<rect x="${x - 12}" y="170" width="24" height="270" rx="12" fill="${shade(c, -0.15)}" transform="rotate(${(i - (antennas - 1) / 2) * 8} ${x} 440)"/>`; }).join('')}
<path d="M140 450 Q140 410 190 410 H610 Q660 410 660 450 V560 Q660 590 630 590 H170 Q140 590 140 560 Z" fill="${c}"/><path d="M140 450 Q140 410 190 410 H610 Q660 410 660 450 V470 H140 Z" fill="${shade(c, 0.15)}"/>
${Array.from({ length: 6 }, (_, i) => `<circle cx="${230 + i * 60}" cy="520" r="8" fill="${i < 4 ? '#2af598' : '#4dabf7'}"/>`).join('')}<path d="M360 300 q40 -40 80 0 M335 270 q65 -65 130 0" stroke="#2155d6" stroke-width="10" fill="none" stroke-linecap="round" opacity=".6"/></g>`);
const ap = (c) => wrap(`<g filter="url(#sh)"><ellipse cx="400" cy="440" rx="260" ry="90" fill="${shade(c, -0.12)}"/><ellipse cx="400" cy="420" rx="260" ry="90" fill="${c}"/><ellipse cx="400" cy="420" rx="200" ry="62" fill="${shade(c, 0.06)}"/>
<circle cx="400" cy="420" r="12" fill="#4dabf7"/><path d="M340 290 q60 -50 120 0 M305 250 q95 -80 190 0 M270 210 q130 -110 260 0" stroke="#2155d6" stroke-width="12" fill="none" stroke-linecap="round" opacity=".55"/></g>`);
const sw = (c, ports = 24) => wrap(`<g filter="url(#sh)"><rect x="60" y="330" width="680" height="150" rx="14" fill="${c}"/><rect x="60" y="330" width="680" height="30" rx="14" fill="${shade(c, 0.15)}"/>
${Array.from({ length: ports }, (_, i) => { const row = i % 2; const col = Math.floor(i / 2); const x = 110 + col * (520 / Math.max(1, ports / 2)); return `<rect x="${x}" y="${380 + row * 44}" width="30" height="30" rx="4" fill="#111"/><circle cx="${x + 8}" cy="${376 + row * 44}" r="3" fill="${(i * 7) % 3 ? '#2af598' : '#ffd56b'}"/>`; }).join('')}
<rect x="660" y="385" width="50" height="70" rx="6" fill="#0d1b2a"/><circle cx="685" cy="405" r="6" fill="#2af598"/></g>`);
const ups = (c) => wrap(`<g filter="url(#sh)"><rect x="270" y="150" width="260" height="500" rx="24" fill="${c}"/><rect x="270" y="150" width="260" height="500" rx="24" fill="url(#shine)"/><rect x="310" y="200" width="180" height="90" rx="10" fill="#0d1b2a"/>
<path d="M410 215 l-30 40 h28 l-18 30" stroke="#2af598" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="400" cy="350" r="22" fill="${shade(c, -0.3)}"/>${Array.from({ length: 8 }, (_, i) => `<rect x="310" y="${410 + i * 26}" width="180" height="10" rx="5" fill="${shade(c, -0.2)}"/>`).join('')}</g>`);

export function photosFor(kind, color, opts = {}) {
  switch (kind) {
    case 'phone': return [phoneFront(color), phoneBack(color, opts.cams ?? 3)];
    case 'laptop': return [laptop(color, opts.dark)];
    case 'tablet': return [tablet(color)];
    case 'tv': return [tv(color)];
    case 'console': return [consoleBox(color, opts.accent || '#111')];
    case 'headphones': return [headphones(color)];
    case 'earbuds': return [earbuds(color)];
    case 'speaker': return [speaker(color)];
    case 'watch': return [watch(color)];
    case 'printer': return [printer(color)];
    case 'mic': return [mic(color)];
    case 'desktop': return [desktop(color)];
    case 'projector': return [projector(color)];
    case 'monitor': return [monitor(color)];
    case 'cinema': return [cinema(color)];
    case 'router': return [router(color, opts.antennas ?? 4)];
    case 'ap': return [ap(color)];
    case 'switch': return [sw(color, opts.ports ?? 24)];
    case 'ups': return [ups(color)];
    default: return [charger(color)];
  }
}

// Close-ups of defects for the demo: a surface, the defect, and a red ring around it.
const ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#ef4444" stroke-width="7" stroke-dasharray="18 10"/>`;
const shot = (inner, bg) => `data:image/svg+xml;base64,${b64(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs><rect width="800" height="600" fill="url(#s)"/>${inner}</svg>`)}`;
const SHOTS = {
  screen_scratch: [() => shot(`<rect x="60" y="40" width="680" height="520" rx="40" fill="#0b1020"/><rect x="60" y="40" width="680" height="520" rx="40" fill="url(#s)" opacity=".25"/>
    <path d="M250 330 L470 250" stroke="#cbd5e1" stroke-width="3" opacity=".85"/><path d="M270 345 L430 288" stroke="#e2e8f0" stroke-width="1.6" opacity=".7"/>${ring(360, 295, 150)}`, ['#1e293b', '#334155']), 'Rayure fine sur l\'écran, visible écran éteint'],
  screen_crack: [() => shot(`<rect x="60" y="40" width="680" height="520" rx="40" fill="#0b1020"/>
    <g stroke="#e2e8f0" stroke-width="2.5" fill="none" opacity=".9"><path d="M520 180 L440 260 L380 250 L300 330"/><path d="M520 180 L560 300 L540 420"/><path d="M520 180 L640 150"/><path d="M520 180 L470 90"/><path d="M440 260 L430 380 L360 470"/><path d="M560 300 L660 330"/></g>${ring(520, 200, 120)}`, ['#1e293b', '#334155']), 'Vitre fissurée en haut à droite'],
  body_marks: [() => shot(`<rect x="40" y="60" width="720" height="480" rx="60" fill="#9aa3ad"/><rect x="40" y="60" width="720" height="480" rx="60" fill="url(#s)" opacity=".35"/>
    <path d="M140 120 q30 -14 70 -6" stroke="#5b6470" stroke-width="5" fill="none"/><circle cx="170" cy="130" r="10" fill="#6b7480"/><path d="M120 150 l60 10" stroke="#e5e7eb" stroke-width="3"/>${ring(165, 135, 85)}`, ['#d1d5db', '#9ca3af']), 'Petit choc et traces sur le coin'],
  keyboard: [() => shot(`<rect x="30" y="80" width="740" height="440" rx="24" fill="#1f2937"/>${[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((c) => `<rect x="${60 + c * 86}" y="${110 + r * 98}" width="74" height="80" rx="10" fill="${r === 1 && c === 3 ? '#4b5563' : '#374151'}"/>`).join('')).join('')}
    <text x="${60 + 3 * 86 + 37}" y="${110 + 98 + 52}" fill="#9ca3af" font-family="sans-serif" font-size="30" text-anchor="middle">E</text>${ring(60 + 3 * 86 + 37, 110 + 98 + 40, 70)}`, ['#111827', '#1f2937']), 'Touche E usée, elle fonctionne'],
  camera_back: [() => shot(`<rect x="60" y="40" width="680" height="520" rx="60" fill="#1f2937"/><circle cx="330" cy="300" r="120" fill="#0b1020" stroke="#4b5563" stroke-width="14"/><circle cx="330" cy="300" r="55" fill="#111827"/>
    <g stroke="#e5e7eb" stroke-width="2.5" opacity=".9"><path d="M300 220 L340 300 L310 380"/><path d="M340 300 L410 270"/></g>${ring(330, 300, 160)}`, ['#374151', '#1f2937']), 'Verre de l\'appareil photo arrière fissuré'],
};
export function defectShotsFor(defects = []) {
  return defects.filter((k) => SHOTS[k]).slice(0, 3).map((k) => ({ src: SHOTS[k][0](), note: SHOTS[k][1] }));
}
