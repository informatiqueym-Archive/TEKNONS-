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
    default: return [charger(color)];
  }
}
