// Words shared by the online store, its back office and the server, in French
// and English: condition classes, cosmetic grades, the defects checklist, and a
// glossary that shows common catalogue words (categories, spec labels, colours)
// in English without the shop having to type everything twice.

/** The four condition classes a customer filters on. */
export const CONDITIONS = {
  neuf: { fr: 'Neuf', en: 'New', hint_fr: 'Jamais utilisé, dans sa boîte', hint_en: 'Never used, in its box', tone: 'g' },
  reconditionne: { fr: 'Reconditionné', en: 'Refurbished', hint_fr: 'Contrôlé, réparé si besoin, garanti', hint_en: 'Checked, repaired if needed, with warranty', tone: 'b' },
  occasion: { fr: 'Occasion', en: 'Used', hint_fr: 'Déjà utilisé, vendu en l\'état décrit', hint_en: 'Pre-owned, sold as described', tone: '' },
  pieces: { fr: 'Pour pièces', en: 'For parts', hint_fr: 'Ne marche pas, utile pour réparer', hint_en: 'Not working, useful for repairs', tone: 'rd' },
};
export const CONDITION_KEYS = Object.keys(CONDITIONS);

/** How it looks, for refurbished and used devices. */
export const GRADES = {
  comme_neuf: { fr: 'Comme neuf', en: 'Like new' },
  tres_bon: { fr: 'Très bon état', en: 'Very good' },
  bon: { fr: 'Bon état', en: 'Good' },
  correct: { fr: 'État correct', en: 'Fair' },
};

/** The checklist of what does not work or shows wear, like on classified-ad sites. */
export const DEFECTS = {
  screen_scratch: { fr: 'Écran rayé', en: 'Scratched screen', g: 'look' },
  screen_crack: { fr: 'Écran fissuré ou cassé', en: 'Cracked or broken screen', g: 'work' },
  dead_pixels: { fr: 'Pixels morts ou taches à l\'écran', en: 'Dead pixels or spots on screen', g: 'work' },
  body_marks: { fr: 'Coque rayée ou cabossée', en: 'Scratched or dented body', g: 'look' },
  battery_weak: { fr: 'Batterie faible', en: 'Weak battery', g: 'work' },
  battery_replace: { fr: 'Batterie à remplacer', en: 'Battery needs replacing', g: 'work' },
  camera_back: { fr: 'Caméra arrière défectueuse', en: 'Rear camera faulty', g: 'work' },
  camera_front: { fr: 'Caméra avant défectueuse', en: 'Front camera faulty', g: 'work' },
  faceid: { fr: 'Face ID ou empreinte ne marche pas', en: 'Face ID or fingerprint not working', g: 'work' },
  speaker: { fr: 'Haut-parleur faible ou qui grésille', en: 'Weak or crackling speaker', g: 'work' },
  mic: { fr: 'Micro défectueux', en: 'Faulty microphone', g: 'work' },
  charging_port: { fr: 'Port de charge capricieux', en: 'Loose charging port', g: 'work' },
  port_dead: { fr: 'Un port ou une prise ne fonctionne pas', en: 'One port or socket does not work', g: 'work' },
  buttons: { fr: 'Bouton défectueux', en: 'Faulty button', g: 'work' },
  wifi_bt: { fr: 'Wi-Fi ou Bluetooth instable', en: 'Unstable Wi-Fi or Bluetooth', g: 'work' },
  keyboard: { fr: 'Touches du clavier défectueuses', en: 'Faulty keyboard keys', g: 'work' },
  trackpad: { fr: 'Pavé tactile défectueux', en: 'Faulty trackpad', g: 'work' },
  hinge: { fr: 'Charnière fragile', en: 'Weak hinge', g: 'work' },
  water: { fr: 'Traces d\'oxydation (eau)', en: 'Signs of water damage', g: 'work' },
  network_locked: { fr: 'Bloqué sur un opérateur', en: 'Carrier locked', g: 'work' },
  account_locked: { fr: 'Bloqué compte iCloud ou Google', en: 'iCloud or Google account locked', g: 'work' },
  no_power: { fr: 'Ne s\'allume pas', en: 'Does not power on', g: 'work' },
  no_charger: { fr: 'Sans chargeur', en: 'No charger included', g: 'box' },
  no_box: { fr: 'Sans boîte d\'origine', en: 'No original box', g: 'box' },
  no_remote: { fr: 'Sans télécommande d\'origine', en: 'No original remote', g: 'box' },
};
export const DEFECT_GROUPS = { work: { fr: 'Ce qui ne marche pas bien', en: 'What does not work well' }, look: { fr: 'Aspect', en: 'Appearance' }, box: { fr: 'Ce qui manque', en: 'What is missing' } };

/** Common catalogue words, French → English. Longest phrases are tried first. */
const GLOSSARY = {
  // defect photo notes
  'Rayure fine sur l\'écran, visible écran éteint': 'Fine scratch on the screen, visible when it is off', 'Vitre fissurée en haut à droite': 'Cracked glass, top right',
  'Petit choc et traces sur le coin': 'Small dent and marks on the corner', 'Touche E usée, elle fonctionne': 'Worn E key, it works', 'Verre de l\'appareil photo arrière fissuré': 'Cracked rear camera glass',
  // categories
  'Ordinateurs portables': 'Laptops', 'Tablettes': 'Tablets', 'Télévisions': 'TVs', 'Consoles et jeux': 'Consoles & games', 'Montres connectées': 'Smartwatches',
  'Ordinateurs de bureau': 'Desktop computers', 'Écrans et moniteurs': 'Monitors & screens', 'Imprimantes et scanners': 'Printers & scanners', 'Projecteurs': 'Projectors',
  'Home cinéma et barres de son': 'Home cinema & soundbars', 'Microphones': 'Microphones', 'Routeurs et modems': 'Routers & modems', 'Points d\'accès Wi-Fi': 'Wi-Fi access points',
  'Switchs réseau': 'Network switches', 'Onduleurs': 'UPS & power backup', 'Smartphones': 'Smartphones', 'Audio': 'Audio',
  'Accessoires': 'Accessories', 'Téléphones': 'Phones', 'Pièces détachées': 'Spare parts', 'Ordinateurs': 'Computers',
  // spec labels
  'Stockage': 'Storage', 'Batterie': 'Battery', 'Écran': 'Screen', 'Réseau': 'Network', 'Inclus': 'Included', 'Processeur': 'Processor', 'Mémoire': 'Memory',
  'Clavier': 'Keyboard', 'Système': 'System', 'Connexion': 'Connectivity', 'Taille': 'Size', 'Résolution': 'Resolution', 'Appareil photo': 'Camera', 'Stylet': 'Stylus',
  'Double SIM': 'Dual SIM', 'Boîtier': 'Case', 'Réduction de bruit': 'Noise cancelling', 'Autonomie': 'Battery life', 'Étanche': 'Waterproof', 'Bracelet': 'Strap',
  'Fonctions': 'Features', 'Puissance': 'Power', 'Version': 'Version', 'Panne': 'Fault', 'Couleur': 'Colour',
  // values
  'Débloqué tout opérateur': 'Unlocked, all carriers', 'Débloqué': 'Unlocked', 'Fonctionne': 'Works', 'Ne fonctionne pas': 'Does not work', 'Oui': 'Yes', 'Non': 'No',
  'Avec lecteur disque': 'With disc drive', 'de capacité': 'capacity', 'Double batterie': 'Dual battery', 'Active': 'Active', 'sans rayure': 'no scratches',
  'manettes': 'controllers', 'manette': 'controller', 'génération': 'generation', 'pour pièces': 'for parts', 'écran cassé': 'broken screen', 'carte mère HS': 'dead motherboard',
  'Télécommande, pied, câble': 'Remote, stand, cable', 'Câble': 'Cable', 'câbles': 'cables', 'coque offerte': 'free case', 'neuf': 'new', 'Sport, neuf': 'Sport, new',
  'Recharge votre téléphone': 'Charges your phone', 'Cardio, sommeil': 'Heart rate, sleep', 'appels possibles': 'calls possible',
  // countries and brands
  'Belgique': 'Belgium', 'Allemagne': 'Germany', 'Pays-Bas': 'Netherlands', 'Espagne': 'Spain', 'Italie': 'Italy', 'Royaume-Uni': 'United Kingdom', 'États-Unis': 'United States', 'Générique': 'Generic',
  // colours
  'Bleu Alpin': 'Alpine Blue', 'Gris sidéral': 'Space Grey', 'Noir': 'Black', 'Blanc': 'White', 'Bleu': 'Blue', 'Rouge': 'Red', 'Violet': 'Purple', 'Neige': 'Snow', 'Vert': 'Green', 'Gris': 'Grey', 'Argent': 'Silver',
  // device words
  'Casque': 'Headphones', 'Enceinte': 'Speaker', 'Chargeur rapide': 'Fast charger', 'Coque silicone': 'Silicone case', 'tous modèles': 'all models', 'Verre trempé': 'Tempered glass', 'pose offerte': 'free fitting',
  'Ventilateur': 'Fan', 'Type': 'Type', 'Vitesse': 'Speed', 'Ports': 'Ports', 'Luminosité': 'Brightness', 'Portée': 'Range', 'Alimentation': 'Power supply', 'Fonctions': 'Features',
  'Impression': 'Printing', 'Recto verso': 'Double-sided', 'Laser couleur': 'Colour laser', 'Laser noir et blanc': 'Mono laser', 'Jet d\'encre': 'Inkjet', 'Réservoirs d\'encre': 'Ink tanks',
  'Imprimante': 'Printer', 'Imprimante multifonction': 'All-in-one printer', 'Copie, scan': 'Copy, scan', 'pages/min': 'pages/min', 'Connexion Wi-Fi': 'Wi-Fi connection',
  'Vidéoprojecteur': 'Projector', 'Écran incurvé': 'Curved screen', 'Barre de son': 'Soundbar', 'caisson de basses': 'subwoofer', 'Micro': 'Microphone', 'micro-cravate': 'lavalier mic',
  'Routeur': 'Router', 'Point d\'accès': 'Access point', 'Modem 4G': '4G modem', 'Onduleur': 'UPS', 'Unité centrale': 'Desktop tower', 'Tout-en-un': 'All-in-one', 'Contrôleur': 'Controller',
  'administrable': 'managed', 'non administrable': 'unmanaged', 'plafond': 'ceiling', 'intérieur': 'indoor', 'extérieur': 'outdoor', 'appareils': 'devices', 'Cartouche': 'Cartridge', 'toner': 'toner',
  'Heures de lampe': 'Lamp hours', 'heures': 'hours', 'autonomie': 'runtime', 'prises': 'outlets', 'Pied et câble XLR': 'Stand and XLR cable', 'Bras articulé': 'Boom arm', 'sans fil': 'wireless', 'avec pavé numérique': 'with number pad',
};
const KEYS = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RX = new RegExp(`(^|[^\\p{L}])(${KEYS.map(esc).join('|')})(?=$|[^\\p{L}])`, 'gu');

/** Shows catalogue text in English: glossary words, "Go"/"To" → GB/TB, decimal commas. */
export function enText(s) {
  if (!s) return s;
  return String(s).replace(RX, (m, pre, w) => pre + GLOSSARY[w])
    .replace(/(\d)\s?Go\b/g, '$1 GB').replace(/(\d)\s?To\b/g, '$1 TB').replace(/(\d),(\d)/g, '$1.$2').replace(/(\d)e (gen)/g, (m, d, g) => `${d}${d === '1' ? 'st' : d === '2' ? 'nd' : d === '3' ? 'rd' : 'th'} ${g}`);
}

export const condLabel = (k, lang = 'fr') => CONDITIONS[k]?.[lang] || k || '';
export const gradeLabel = (k, lang = 'fr') => GRADES[k]?.[lang] || '';
export const defectLabel = (k, lang = 'fr') => DEFECTS[k]?.[lang] || k;
/** One line for receipts and labels: "Occasion · Bon état · Défauts : batterie faible, coque rayée". */
export function conditionLine(it, lang = 'fr') {
  if (!it || !it.condition) return '';
  const parts = [condLabel(it.condition, lang)];
  if (it.grade && it.condition !== 'neuf' && it.condition !== 'pieces') parts.push(gradeLabel(it.grade, lang));
  const d = (it.defects || []).map((k) => defectLabel(k, lang).toLowerCase());
  if (it.defects_note) d.push(it.defects_note);
  if (d.length) parts.push(`${lang === 'en' ? 'Defects' : 'Défauts'} : ${d.join(', ')}`.replace(' :', lang === 'en' ? ':' : ' :'));
  return parts.join(' · ');
}
