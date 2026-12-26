// Demo electronics shop for Teknons POS + online store: used phones, laptops,
// tablets, TVs and consoles imported from the USA and Europe, sold at the till
// and online, with one shared stock.
//   MODULES=shop DATA_DIR=./data node scripts/seed-electronics.mjs   → demo@teknons.cm / demo1234
// Goes through the real HTTP API, so stock, sales, loyalty and accounting stay consistent.
import path from 'node:path';
import { createApp } from '../app.js';
import { createCompany } from '../core/routes.js';
import { hashPassword } from '../core/auth.js';
import { now } from '../core/schema.js';
import { photosFor, defectShotsFor } from './demo-photos.mjs';

const dataDir = process.env.DATA_DIR || path.resolve('data');
const env = { ...process.env, MODULES: 'shop', MOMO_MODE: process.env.MOMO_MODE || 'simulation' };
const app = createApp({ dbFile: path.join(dataDir, 'teknons.db'), env, jobs: false });
const { db, modules } = app;
const email = 'demo@teknons.cm', password = 'demo1234';
if (db.get('SELECT id FROM users WHERE email = ?', email)) { console.log('Demo company already exists:', email); process.exit(0); }
const SHOP = process.env.SHOP_NAME || 'Abundant Grace Informatique';
const SHORT = process.env.SHOP_SHORT || SHOP;

const { companyId } = createCompany(db, modules, { company: SHOP, name: 'Franck Demo', email, password, phone: '673799674' });
db.run(`UPDATE companies SET legal_form = 'Ets', niu = 'P012345678901K', rccm = 'RC/DLA/2021/A/1187', address = 'Bonabéri', city = 'Douala', phone = '+237 673 799 674',
  momo_number = '673 799 674', om_number = '691 23 45 67', invoice_footer = ? WHERE id = ?`, `${SHOP} · Bonabéri, Douala · Garantie sur tous nos appareils`, companyId);
for (const [name, mail, role] of [['Grâce Caissière', 'caisse@teknons.cm', 'cashier'], ['Nadège Gérante', 'gerant@teknons.cm', 'manager'], ['Ibrahim Magasinier', 'stock@teknons.cm', 'storekeeper'], ['Aline Comptable', 'compta@teknons.cm', 'accountant']]) {
  db.run('INSERT INTO users (company_id, name, email, password_hash, role, created_at) VALUES (?,?,?,?,?,?)', companyId, name, mail, hashPassword(password), role, now());
}

await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${app.server.address().port}`;
let cookie = '';
async function call(method, p, body, keepCookie = true) {
  const res = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', Cookie: keepCookie ? cookie : '' }, body: body ? JSON.stringify(body) : undefined });
  const set = res.headers.get('set-cookie'); if (set && keepCookie) cookie = set.split(';')[0];
  const data = await res.json().catch(() => null);
  if (res.status >= 300) throw new Error(`${method} ${p} → ${res.status} ${JSON.stringify(data)}`);
  return data;
}
const get = (p) => call('GET', p), post = (p, b) => call('POST', p, b || {}), put = (p, b) => call('PUT', p, b);
const pub = (m, p, b) => call(m, p, b, false); // the public store: no sign-in
const login = (mail) => post('/api/auth/login', { email: mail, password });

await login(email);
const meta = await get('/api/shop/meta');
const shopStore = meta.stores[0];
await put(`/api/shop/stores/${shopStore.id}`, { name: `${SHORT} Bonabéri`, address: 'Bonabéri, Douala', phone: '673 799 674' });
await put('/api/shop/settings', { manager_pin: '2580', points_per_amount: 5000, point_value: 50, min_points_redeem: 100, max_discount_pct: 5,
  receipt_footer: 'Garantie selon l\'étiquette, sur présentation de ce ticket. Échange sous 7 jours si défaut constaté. WhatsApp : 673 799 674' });
await put('/api/shop/web/settings', { enabled: true, store_id: shopStore.id,
  tagline_en: 'Used phones, computers and electronics imported from the USA and Europe. Tested, with warranty, delivered in Douala.',
  about_en: 'Every device is checked in our workshop before it goes on sale: battery, screen, cameras, network. You see the real condition, every defect and the warranty on each listing.',
  hours_en: 'Monday to Saturday, 8:30 am – 7:30 pm', tagline: 'Téléphones, ordinateurs et électronique d\'occasion importés des USA et d\'Europe. Testés, garantis, livrés à Douala.',
  about: 'Chaque appareil est contrôlé dans notre atelier avant la mise en vente : batterie, écran, caméras, réseau. Vous voyez l\'état réel et la garantie sur chaque fiche.',
  whatsapp: '237673799674', pickup_address: 'Bonabéri, Douala', city: 'Douala', delivery_fee_city: 1500, delivery_fee_other: 5000, cod: true, hours: 'Lundi à samedi, 8 h 30 – 19 h 30',
  pay_mode: 'manual', mtn_merchant: '673 79 96 74', om_merchant: '691 23 45 67', merchant_name: 'ABUNDANT GRACE INFORMATIQUE' });

const sup = {};
for (const [k, name, phone, city] of [['usa', 'TechSource USA (Atlanta)', '+1 404 555 0142', 'Atlanta'], ['eu', 'EuroRefurb (Bruxelles)', '+32 2 555 01 88', 'Bruxelles'], ['local', 'Grossiste Accessoires Akwa', '699 11 22 33', 'Douala']]) {
  sup[k] = (await post('/api/partners', { kind: 'supplier', name, phone, city })).id;
}
const cats = {};
for (const [k, name, color, pos] of [['tel', 'Smartphones', '#0B8AC9', 1], ['pc', 'Ordinateurs portables', '#1F3A93', 2], ['tab', 'Tablettes', '#7A5AF8', 3], ['tv', 'Télévisions', '#C93636', 4],
  ['desk', 'Ordinateurs de bureau', '#334155', 5], ['mon', 'Écrans et moniteurs', '#0E7490', 6], ['prn', 'Imprimantes et scanners', '#475569', 7], ['proj', 'Projecteurs', '#9333EA', 8],
  ['hc', 'Home cinéma et barres de son', '#B91C1C', 9], ['mic', 'Microphones', '#DB2777', 10], ['rtr', 'Routeurs et modems', '#2563EB', 11], ['ap', 'Points d\'accès Wi-Fi', '#0891B2', 12],
  ['sw', 'Switchs réseau', '#1E40AF', 13], ['ups', 'Onduleurs', '#CA8A04', 14],
  ['jeu', 'Consoles et jeux', '#1BAF7A', 15], ['audio', 'Audio', '#FF7900', 16], ['watch', 'Montres connectées', '#A66300', 17], ['acc', 'Accessoires', '#5B6476', 18]]) {
  cats[k] = (await post('/api/shop/categories', { name, color, position: pos })).id;
}

// [cat, name, price, cost, supplier, qty, web: {brand, condition, origin, warranty, new_price, kind, color, specs, featured, desc}]
const S = (o) => Object.entries(o);
const ITEMS = [
  ['tel', 'iPhone 13 Pro 128 Go – Bleu Alpin', 365000, 290000, 'usa', 2, { brand: 'Apple', condition: 'tres_bon', origin: 'USA', warranty: 6, new_price: 650000, kind: 'phone', color: '#8fa9c4', featured: 1,
    specs: S({ 'Stockage': '128 Go', 'Batterie': '89 % de capacité', 'Écran': '6,1" Super Retina XDR 120 Hz, sans rayure', 'Réseau': 'Débloqué tout opérateur (MTN, Orange, Camtel)', 'Face ID': 'Fonctionne', 'Inclus': 'Câble USB-C vers Lightning, coque offerte' }),
    desc: 'Importé des États-Unis, débloqué. Légères traces d\'usage sur le cadre, écran parfait. Testé : réseau, Face ID, caméras, haut-parleurs.' }],
  ['tel', 'iPhone 12 64 Go – Noir', 215000, 165000, 'usa', 3, { defects: ['body_marks', 'screen_scratch'], brand: 'Apple', condition: 'bon', origin: 'USA', warranty: 3, new_price: 420000, kind: 'phone', color: '#2b2b2e', cams: 2,
    specs: S({ 'Stockage': '64 Go', 'Batterie': '84 %', 'Écran': '6,1" OLED', 'Réseau': 'Débloqué', 'Inclus': 'Câble' }), desc: 'Bon état général, quelques marques au dos. Parfait premier iPhone.' }],
  ['tel', 'iPhone 11 128 Go – Blanc', 165000, 125000, 'eu', 2, { refurb: 1, brand: 'Apple', condition: 'tres_bon', origin: 'Europe (Belgique)', warranty: 3, new_price: 330000, kind: 'phone', color: '#f0efe9', cams: 2,
    specs: S({ 'Stockage': '128 Go', 'Batterie': '91 %', 'Écran': '6,1" Liquid Retina', 'Réseau': 'Débloqué' }), desc: 'Reconditionné en Belgique, batterie récente.' }],
  ['tel', 'iPhone XR 64 Go – Rouge', 115000, 85000, 'eu', 1, { defects: ['battery_weak', 'no_box'], brand: 'Apple', condition: 'bon', origin: 'Europe (France)', warranty: 3, new_price: 250000, kind: 'phone', color: '#c8102e', cams: 1,
    specs: S({ 'Stockage': '64 Go', 'Batterie': '82 %', 'Réseau': 'Débloqué' }), desc: 'Dernier exemplaire en rouge.' }],
  ['tel', 'Samsung Galaxy S22 Ultra 256 Go – Noir', 395000, 315000, 'usa', 1, { brand: 'Samsung', condition: 'comme_neuf', origin: 'USA', warranty: 6, new_price: 720000, kind: 'phone', color: '#1f2226', featured: 1,
    specs: S({ 'Stockage': '256 Go / 12 Go RAM', 'Écran': '6,8" Dynamic AMOLED 120 Hz', 'Stylet': 'S Pen inclus', 'Double SIM': 'Oui (SIM + eSIM)', 'Réseau': 'Débloqué' }), desc: 'Comme neuf, aucune trace. Version US débloquée.' }],
  ['tel', 'Samsung Galaxy S21 128 Go – Violet', 185000, 140000, 'eu', 2, { defects: ['screen_scratch'], brand: 'Samsung', condition: 'tres_bon', origin: 'Europe (Allemagne)', warranty: 3, new_price: 380000, kind: 'phone', color: '#a99bc9',
    specs: S({ 'Stockage': '128 Go / 8 Go RAM', 'Écran': '6,2" AMOLED 120 Hz', 'Double SIM': 'Oui' }), desc: 'Version européenne double SIM.' }],
  ['tel', 'Samsung Galaxy A54 128 Go – Lime', 145000, 112000, 'eu', 3, { brand: 'Samsung', condition: 'comme_neuf', origin: 'Europe (France)', warranty: 6, new_price: 230000, kind: 'phone', color: '#d4e9a6',
    specs: S({ 'Stockage': '128 Go / 8 Go RAM', 'Batterie': '5 000 mAh', 'Double SIM': 'Oui' }), desc: 'Quasi neuf, sous garantie.' }],
  ['tel', 'Google Pixel 7 128 Go – Neige', 175000, 132000, 'usa', 1, { brand: 'Google', condition: 'tres_bon', origin: 'USA', warranty: 3, new_price: 360000, kind: 'phone', color: '#e9e8e3', cams: 2,
    specs: S({ 'Stockage': '128 Go', 'Appareil photo': '50 MP, le meilleur en basse lumière', 'Réseau': 'Débloqué' }), desc: 'Pour les amateurs de photo.' }],
  ['pc', 'MacBook Air M1 13" 8 Go / 256 Go – Gris sidéral', 385000, 305000, 'usa', 2, { brand: 'Apple', condition: 'tres_bon', origin: 'USA', warranty: 6, new_price: 700000, kind: 'laptop', color: '#9a9ca1', featured: 1,
    specs: S({ 'Processeur': 'Apple M1', 'Mémoire': '8 Go', 'Stockage': '256 Go SSD', 'Batterie': '93 %, 15 h d\'autonomie', 'Clavier': 'QWERTY US (autocollants AZERTY offerts)' }), desc: 'Silencieux, rapide, autonomie d\'une journée.' }],
  ['pc', 'MacBook Pro 2019 13" i5 / 8 Go / 256 Go', 295000, 230000, 'usa', 1, { defects: ['body_marks', 'keyboard'], brand: 'Apple', condition: 'bon', origin: 'USA', warranty: 3, new_price: 650000, kind: 'laptop', color: '#b9bbbf',
    specs: S({ 'Processeur': 'Intel Core i5 quadricœur', 'Mémoire': '8 Go', 'Stockage': '256 Go SSD', 'Touch Bar': 'Oui' }), desc: 'Quelques marques sur la coque.' }],
  ['pc', 'HP EliteBook 840 G6 i5 / 16 Go / 512 Go', 205000, 150000, 'eu', 4, { refurb: 1, brand: 'HP', condition: 'tres_bon', origin: 'Europe (Pays-Bas)', warranty: 6, new_price: 520000, kind: 'laptop', color: '#c4c7cc', featured: 1,
    specs: S({ 'Processeur': 'Intel Core i5 8e génération', 'Mémoire': '16 Go', 'Stockage': '512 Go SSD', 'Écran': '14" Full HD', 'Système': 'Windows 11 Pro', 'Clavier': 'AZERTY rétroéclairé' }), desc: 'Le portable pro par excellence, idéal bureau et étudiants.' }],
  ['pc', 'Dell Latitude 7490 i7 / 16 Go / 256 Go', 195000, 142000, 'usa', 3, { refurb: 1, brand: 'Dell', condition: 'bon', origin: 'USA', warranty: 3, new_price: 480000, kind: 'laptop', color: '#3a3d42', dark: true,
    specs: S({ 'Processeur': 'Intel Core i7 8e génération', 'Mémoire': '16 Go', 'Stockage': '256 Go SSD', 'Écran': '14" Full HD', 'Système': 'Windows 11 Pro' }), desc: 'Robuste, batterie neuve installée.' }],
  ['pc', 'Lenovo ThinkPad T480 i5 / 8 Go / 256 Go', 155000, 110000, 'eu', 3, { refurb: 1, brand: 'Lenovo', condition: 'tres_bon', origin: 'Europe (Allemagne)', warranty: 3, new_price: 400000, kind: 'laptop', color: '#26282b', dark: true,
    specs: S({ 'Processeur': 'Intel Core i5 8e génération', 'Mémoire': '8 Go', 'Stockage': '256 Go SSD', 'Batterie': 'Double batterie' }), desc: 'Increvable, double batterie pour les coupures.' }],
  ['pc', 'HP ProBook 450 G7 i3 / 8 Go / 256 Go', 135000, 98000, 'eu', 2, { defects: ['no_box'], brand: 'HP', condition: 'bon', origin: 'Europe (France)', warranty: 3, new_price: 330000, kind: 'laptop', color: '#a7abb1',
    specs: S({ 'Processeur': 'Intel Core i3 10e génération', 'Écran': '15,6" avec pavé numérique', 'Système': 'Windows 11' }), desc: 'Grand écran à petit prix.' }],
  ['tab', 'iPad 9e génération 64 Go Wi-Fi', 155000, 118000, 'usa', 2, { refurb: 1, brand: 'Apple', condition: 'comme_neuf', origin: 'USA', warranty: 6, new_price: 270000, kind: 'tablet', color: '#9a9ca1',
    specs: S({ 'Stockage': '64 Go', 'Écran': '10,2" Retina', 'Connexion': 'Wi-Fi' }), desc: 'Parfait pour les enfants et l\'école.' }],
  ['tab', 'Samsung Galaxy Tab A8 32 Go 4G', 95000, 70000, 'eu', 2, { defects: ['no_box'], brand: 'Samsung', condition: 'tres_bon', origin: 'Europe (Espagne)', warranty: 3, new_price: 180000, kind: 'tablet', color: '#55585e',
    specs: S({ 'Stockage': '32 Go + microSD', 'Écran': '10,5"', 'Connexion': '4G + Wi-Fi, appels possibles' }), desc: 'Avec carte SIM : internet partout.' }],
  ['tv', 'Samsung Smart TV 55" 4K Crystal UHD', 245000, 185000, 'eu', 2, { brand: 'Samsung', condition: 'tres_bon', origin: 'Europe (Belgique)', warranty: 6, new_price: 450000, kind: 'tv', color: '#2a2c30', featured: 1,
    specs: S({ 'Taille': '55" (139 cm)', 'Résolution': '4K UHD', 'Smart TV': 'Netflix, YouTube, Canal+', 'Inclus': 'Télécommande, pied, câble' }), desc: 'Image impeccable, livrée et installée à Douala.' }],
  ['tv', 'LG Smart TV 43" Full HD', 135000, 98000, 'eu', 2, { defects: ['body_marks'], brand: 'LG', condition: 'bon', origin: 'Europe (France)', warranty: 3, new_price: 260000, kind: 'tv', color: '#3a3d42',
    specs: S({ 'Taille': '43" (109 cm)', 'Résolution': 'Full HD', 'Smart TV': 'webOS, YouTube, Netflix' }), desc: 'Petite trace sur le cadre, invisible de face.' }],
  ['jeu', 'PlayStation 5 Standard 825 Go + 1 manette', 335000, 270000, 'usa', 1, { brand: 'Sony', condition: 'tres_bon', origin: 'USA', warranty: 6, new_price: 520000, kind: 'console', color: '#f2f2f2', accent: '#111318', featured: 1,
    specs: S({ 'Version': 'Avec lecteur disque', 'Stockage': '825 Go', 'Inclus': 'Manette DualSense, câbles' }), desc: 'Testée avec 3 jeux, ventilation nettoyée.' }],
  ['jeu', 'PlayStation 4 Pro 1 To + 2 manettes', 185000, 140000, 'eu', 2, { defects: ['body_marks'], brand: 'Sony', condition: 'bon', origin: 'Europe (Italie)', warranty: 3, new_price: 330000, kind: 'console', color: '#1b1c20', accent: '#2c2e33',
    specs: S({ 'Stockage': '1 To', 'Inclus': '2 manettes, FIFA 23' }), desc: 'Livrée avec FIFA 23.' }],
  ['jeu', 'Nintendo Switch OLED – Blanc', 215000, 165000, 'usa', 1, { brand: 'Nintendo', condition: 'comme_neuf', origin: 'USA', warranty: 6, new_price: 330000, kind: 'console', color: '#f4f4f4', accent: '#e60012',
    specs: S({ 'Écran': '7" OLED', 'Stockage': '64 Go' }), desc: 'Comme neuve, en boîte.' }],
  ['audio', 'AirPods Pro (2e génération)', 115000, 85000, 'usa', 3, { brand: 'Apple', condition: 'comme_neuf', origin: 'USA', warranty: 3, new_price: 180000, kind: 'earbuds', color: '#f7f7f5',
    specs: S({ 'Réduction de bruit': 'Active', 'Boîtier': 'MagSafe' }), desc: 'Embouts neufs fournis.' }],
  ['audio', 'Casque Bose QuietComfort 45', 125000, 92000, 'usa', 1, { brand: 'Bose', condition: 'tres_bon', origin: 'USA', warranty: 3, new_price: 230000, kind: 'headphones', color: '#2b2d31',
    specs: S({ 'Réduction de bruit': 'Active', 'Autonomie': '24 h' }), desc: 'Coussinets neufs.' }],
  ['audio', 'Enceinte JBL Charge 5', 75000, 54000, 'eu', 3, { brand: 'JBL', condition: 'tres_bon', origin: 'Europe (Pays-Bas)', warranty: 3, new_price: 140000, kind: 'speaker', color: '#1f4fa3',
    specs: S({ 'Autonomie': '20 h', 'Étanche': 'IP67', 'Powerbank': 'Recharge votre téléphone' }), desc: 'Le son qui tient toute la soirée.' }],
  ['watch', 'Apple Watch Series 7 45 mm GPS', 135000, 98000, 'usa', 2, { brand: 'Apple', condition: 'tres_bon', origin: 'USA', warranty: 3, new_price: 260000, kind: 'watch', color: '#3b3e44',
    specs: S({ 'Taille': '45 mm', 'Batterie': '92 %', 'Bracelet': 'Sport, neuf' }), desc: 'Bracelet neuf offert.' }],
  ['watch', 'Samsung Galaxy Watch 5 44 mm', 85000, 62000, 'eu', 2, { defects: ['no_charger', 'no_box'], brand: 'Samsung', condition: 'tres_bon', origin: 'Europe (France)', warranty: 3, new_price: 180000, kind: 'watch', color: '#56595f',
    specs: S({ 'Taille': '44 mm', 'Fonctions': 'Cardio, sommeil, SpO2' }), desc: '' }],
  ['audio', 'AirPods 3e génération – neufs', 95000, 72000, 'usa', 3, { brand: 'Apple', condition: 'neuf', origin: 'USA', warranty: 12, new_price: 120000, kind: 'earbuds', color: '#f7f7f5', specs: S({ 'Boîtier': 'MagSafe' }), desc: 'Boîte scellée, jamais ouverte.' }],
  ['tel', 'iPhone X 64 Go – pour pièces', 35000, 18000, 'usa', 1, { pieces: 1, defects: ['screen_crack', 'faceid', 'battery_replace'], brand: 'Apple', origin: 'USA', warranty: 0, new_price: 0, kind: 'phone', color: '#2b2b2e', specs: S({ 'Stockage': '64 Go', 'Panne': 'écran cassé' }), desc: 'Carte mère fonctionnelle, idéal pour un réparateur.' }],
  ['tel', 'Samsung Galaxy S10 128 Go – écran cassé', 30000, 15000, 'eu', 1, { pieces: 1, defects: ['screen_crack', 'camera_back'], brand: 'Samsung', origin: 'Europe (France)', warranty: 0, new_price: 0, kind: 'phone', color: '#1f2226', specs: S({ 'Stockage': '128 Go' }), desc: 'S\'allume, écran à remplacer.' }],
  ['pc', 'MacBook Air 2017 13" – pour pièces', 45000, 25000, 'usa', 1, { pieces: 1, defects: ['no_power', 'no_charger'], brand: 'Apple', origin: 'USA', warranty: 0, new_price: 0, kind: 'laptop', color: '#c9cbcf', specs: S({ 'Panne': 'carte mère HS' }), desc: 'Écran, clavier et coque en bon état pour récupération.' }],
  // Office, image and network equipment
  ['desk', 'HP EliteDesk 800 G4 SFF i5 / 8 Go / 256 Go SSD', 145000, 98000, 'eu', 4, { refurb: 1, brand: 'HP', condition: 'tres_bon', origin: 'Europe (Pays-Bas)', warranty: 6, new_price: 420000, kind: 'desktop', color: '#2b2f36', featured: 1,
    specs: S({ 'Type': 'Unité centrale compacte', 'Processeur': 'Intel Core i5 8e génération', 'Mémoire': '8 Go (extensible 64 Go)', 'Stockage': '256 Go SSD', 'Système': 'Windows 11 Pro', 'Ports': '6 USB, DisplayPort, VGA' }),
    desc: 'Idéal pour bureaux, cybercafés et caisses. Reconditionné, nettoyé, Windows activé.', en: 'Ideal for offices, cybercafés and tills. Refurbished, cleaned, Windows activated.' }],
  ['desk', 'Dell OptiPlex 7070 Micro i7 / 16 Go / 512 Go', 215000, 155000, 'usa', 2, { refurb: 1, brand: 'Dell', condition: 'comme_neuf', origin: 'USA', warranty: 6, new_price: 600000, kind: 'desktop', color: '#1f2329',
    specs: S({ 'Type': 'Mini PC', 'Processeur': 'Intel Core i7 9e génération', 'Mémoire': '16 Go', 'Stockage': '512 Go SSD NVMe', 'Système': 'Windows 11 Pro' }), desc: 'Tient dans la main, se fixe derrière l\'écran.', en: 'Fits in your hand, mounts behind the screen.' }],
  ['desk', 'iMac 21,5" 2017 i5 / 8 Go / 1 To', 285000, 210000, 'usa', 1, { defects: ['body_marks'], brand: 'Apple', condition: 'bon', origin: 'USA', warranty: 3, new_price: 750000, kind: 'monitor', color: '#c9cbcf',
    specs: S({ 'Type': 'Tout-en-un', 'Écran': '21,5" Retina 4K', 'Processeur': 'Intel Core i5', 'Mémoire': '8 Go', 'Stockage': '1 To Fusion Drive' }), desc: 'Superbe écran 4K, pour le graphisme et la bureautique.', en: 'Beautiful 4K screen, for design and office work.' }],
  ['desk', 'Lenovo ThinkCentre M720 Tour i3 – pour pièces', 25000, 12000, 'eu', 1, { pieces: 1, defects: ['no_power'], brand: 'Lenovo', origin: 'Europe (Allemagne)', warranty: 0, new_price: 0, kind: 'desktop', color: '#26282b',
    specs: S({ 'Panne': 'Ne démarre pas, alimentation à remplacer' }), desc: 'Boîtier, carte mère et RAM récupérables.', en: 'Case, motherboard and RAM can be recovered.' }],
  ['mon', 'Dell P2419H 24" Full HD IPS', 75000, 48000, 'eu', 6, { refurb: 1, brand: 'Dell', condition: 'tres_bon', origin: 'Europe (Belgique)', warranty: 6, new_price: 160000, kind: 'monitor', color: '#2b2f36', featured: 1,
    specs: S({ 'Taille': '24" (61 cm)', 'Résolution': 'Full HD 1920 × 1080', 'Ports': 'HDMI, DisplayPort, VGA, USB', 'Pied': 'Réglable en hauteur, pivotant' }), desc: 'L\'écran de bureau que tout le monde demande.', en: 'The office monitor everyone asks for.' }],
  ['mon', 'Samsung Odyssey 27" incurvé 144 Hz', 145000, 102000, 'usa', 2, { defects: ['no_box'], brand: 'Samsung', condition: 'tres_bon', origin: 'USA', warranty: 3, new_price: 260000, kind: 'monitor', color: '#111318',
    specs: S({ 'Taille': '27"', 'Type': 'Écran incurvé', 'Fréquence': '144 Hz, 1 ms', 'Résolution': 'Full HD' }), desc: 'Pour le jeu et la PS5.', en: 'For gaming and the PS5.' }],
  ['mon', 'HP E22 G4 22" – pixels morts', 38000, 22000, 'eu', 2, { defects: ['dead_pixels'], brand: 'HP', condition: 'correct', origin: 'Europe (France)', warranty: 1, new_price: 120000, kind: 'monitor', color: '#3a3d42',
    specs: S({ 'Taille': '22"', 'Résolution': 'Full HD' }), desc: 'Deux pixels morts en bas à droite, prix cassé.', en: 'Two dead pixels bottom right, rock-bottom price.' }],
  ['prn', 'Imprimante multifonction HP LaserJet Pro M428fdw', 245000, 175000, 'usa', 2, { refurb: 1, brand: 'HP', condition: 'tres_bon', origin: 'USA', warranty: 6, new_price: 480000, kind: 'printer', color: '#eef0f3', featured: 1,
    specs: S({ 'Impression': 'Laser noir et blanc, 38 pages/min', 'Fonctions': 'Copie, scan, fax', 'Recto verso': 'Automatique', 'Connexion': 'Wi-Fi, réseau, USB', 'Compteur': '12 400 pages' }),
    desc: 'La multifonction des bureaux sérieux. Toner neuf installé.', en: 'The workhorse for serious offices. New toner fitted.' }],
  ['prn', 'Epson EcoTank L3250 Wi-Fi – neuve', 125000, 98000, 'local', 4, { brand: 'Epson', condition: 'neuf', origin: '', warranty: 12, new_price: 0, kind: 'printer', color: '#2b2f36',
    specs: S({ 'Impression': 'Réservoirs d\'encre couleur', 'Fonctions': 'Copie, scan', 'Connexion': 'Wi-Fi' }), desc: 'Encre à petit prix : idéale pour les cybercafés et l\'école.', en: 'Cheap ink: ideal for cybercafés and school.' }],
  ['prn', 'Canon i-SENSYS MF643Cdw laser couleur', 215000, 155000, 'eu', 1, { defects: ['body_marks'], brand: 'Canon', condition: 'bon', origin: 'Europe (France)', warranty: 3, new_price: 420000, kind: 'printer', color: '#f2f3f5',
    specs: S({ 'Impression': 'Laser couleur, 21 pages/min', 'Fonctions': 'Copie, scan', 'Écran': 'Tactile 5"' }), desc: 'Cartes de visite, flyers et devis en couleur.', en: 'Business cards, flyers and quotes in colour.' }],
  ['proj', 'Vidéoprojecteur Epson EB-X41 3600 lumens', 185000, 130000, 'eu', 3, { refurb: 1, brand: 'Epson', condition: 'tres_bon', origin: 'Europe (Belgique)', warranty: 6, new_price: 380000, kind: 'projector', color: '#f4f5f7', featured: 1,
    specs: S({ 'Luminosité': '3 600 lumens', 'Résolution': 'XGA 1024 × 768', 'Ports': 'HDMI, VGA, USB', 'Heures de lampe': '420 heures' }), desc: 'Pour les salles de réunion, églises et écoles. Lampe presque neuve.', en: 'For meeting rooms, churches and schools. Lamp almost new.' }],
  ['proj', 'BenQ TH585 Full HD 3500 lumens', 265000, 195000, 'usa', 1, { brand: 'BenQ', condition: 'comme_neuf', origin: 'USA', warranty: 6, new_price: 520000, kind: 'projector', color: '#ffffff',
    specs: S({ 'Luminosité': '3 500 lumens', 'Résolution': 'Full HD 1080p', 'Heures de lampe': '90 heures' }), desc: 'Le cinéma à la maison sur 3 mètres.', en: 'Home cinema on a 3-metre screen.' }],
  ['hc', 'Barre de son Samsung HW-Q600A 3.1.2 avec caisson', 165000, 118000, 'usa', 2, { brand: 'Samsung', condition: 'tres_bon', origin: 'USA', warranty: 6, new_price: 330000, kind: 'cinema', color: '#202328', featured: 1,
    specs: S({ 'Puissance': '360 W', 'Canaux': '3.1.2 Dolby Atmos', 'Connexion': 'HDMI eARC, Bluetooth, Wi-Fi' }), desc: 'Le son de cinéma pour votre salon.', en: 'Cinema sound for your living room.' }],
  ['hc', 'Home cinéma Sony BDV-E3100 5.1', 135000, 92000, 'eu', 1, { defects: ['no_remote'], brand: 'Sony', condition: 'bon', origin: 'Europe (Italie)', warranty: 3, new_price: 290000, kind: 'cinema', color: '#15171a',
    specs: S({ 'Puissance': '1 000 W', 'Canaux': '5.1', 'Lecteur': 'Blu-ray 3D' }), desc: 'Télécommande universelle fournie.', en: 'Universal remote supplied.' }],
  ['mic', 'Micro Shure SM58 avec pied et câble XLR', 65000, 42000, 'usa', 4, { brand: 'Shure', condition: 'tres_bon', origin: 'USA', warranty: 3, new_price: 120000, kind: 'mic', color: '#2b2f36',
    specs: S({ 'Type': 'Dynamique, cardioïde', 'Inclus': 'Pied et câble XLR' }), desc: 'Le micro des églises, chorales et concerts.', en: 'The microphone for churches, choirs and concerts.' }],
  ['mic', 'Rode NT-USB micro studio pour podcast', 85000, 60000, 'eu', 2, { refurb: 1, brand: 'Rode', condition: 'comme_neuf', origin: 'Europe (Royaume-Uni)', warranty: 6, new_price: 170000, kind: 'mic', color: '#d9dce1',
    specs: S({ 'Type': 'Condensateur USB', 'Inclus': 'Bras articulé, filtre anti-pop' }), desc: 'Pour YouTube, podcasts et enregistrements.', en: 'For YouTube, podcasts and recordings.' }],
  ['mic', 'Micro sans fil double Shure BLX288', 195000, 140000, 'usa', 1, { defects: ['no_box'], brand: 'Shure', condition: 'tres_bon', origin: 'USA', warranty: 3, new_price: 420000, kind: 'mic', color: '#111318',
    specs: S({ 'Type': '2 micros sans fil', 'Portée': '90 m' }), desc: 'Pour pasteurs, animateurs et événements.', en: 'For pastors, MCs and events.' }],
  ['rtr', 'Routeur Wi-Fi 6 TP-Link Archer AX55', 45000, 31000, 'eu', 6, { brand: 'TP-Link', condition: 'comme_neuf', origin: 'Europe (France)', warranty: 6, new_price: 75000, kind: 'router', color: '#111318', featured: 1,
    specs: S({ 'Vitesse': 'AX3000 Wi-Fi 6', 'Ports': '4 Gigabit', 'Portée': 'Maison 4 pièces' }), desc: 'Le Wi-Fi qui ne coupe plus, compatible fibre Camtel et box.', en: 'Wi-Fi that stops cutting out, works with Camtel fibre and boxes.' }],
  ['rtr', 'Modem 4G Huawei B535 (toutes SIM)', 55000, 38000, 'eu', 5, { refurb: 1, brand: 'Huawei', condition: 'tres_bon', origin: 'Europe (Allemagne)', warranty: 3, new_price: 110000, kind: 'router', color: '#f2f3f5', antennas: 2,
    specs: S({ 'Type': 'Modem 4G', 'Réseau': 'Débloqué MTN, Orange, Camtel', 'Appareils': 'Jusqu\'à 64 appareils' }), desc: 'Internet à la maison avec une simple puce.', en: 'Home internet with a simple SIM card.' }],
  ['rtr', 'Routeur MikroTik hEX RB750Gr3', 42000, 28000, 'local', 4, { brand: 'MikroTik', condition: 'neuf', origin: '', warranty: 12, new_price: 0, kind: 'router', color: '#1f2329', antennas: 0,
    specs: S({ 'Ports': '5 Gigabit', 'Fonctions': 'Hotspot, VPN, partage de connexion' }), desc: 'Pour cybercafés, hôtels et entreprises.', en: 'For cybercafés, hotels and businesses.' }],
  ['ap', 'Point d\'accès Ubiquiti UniFi U6 Lite', 85000, 60000, 'usa', 6, { brand: 'Ubiquiti', condition: 'comme_neuf', origin: 'USA', warranty: 6, new_price: 140000, kind: 'ap', color: '#f8fafc', featured: 1,
    specs: S({ 'Vitesse': 'Wi-Fi 6', 'Type': 'Plafond, intérieur', 'Alimentation': 'PoE (injecteur fourni)', 'Appareils': '300 appareils' }), desc: 'Le Wi-Fi pro pour bureaux, hôtels et églises.', en: 'Pro Wi-Fi for offices, hotels and churches.' }],
  ['ap', 'Point d\'accès TP-Link EAP225 Outdoor', 55000, 38000, 'eu', 3, { brand: 'TP-Link', condition: 'tres_bon', origin: 'Europe (Espagne)', warranty: 3, new_price: 95000, kind: 'ap', color: '#e9edf2',
    specs: S({ 'Type': 'Extérieur, étanche', 'Portée': '200 m' }), desc: 'Le Wi-Fi dans la cour et sur le parking.', en: 'Wi-Fi in the yard and the car park.' }],
  ['sw', 'Switch Cisco Catalyst 2960 24 ports PoE administrable', 135000, 90000, 'usa', 3, { refurb: 1, brand: 'Cisco', condition: 'tres_bon', origin: 'USA', warranty: 6, new_price: 450000, kind: 'switch', color: '#2f4f7f',
    specs: S({ 'Ports': '24 Fast Ethernet PoE + 2 Gigabit', 'Type': 'Administrable' }), desc: 'Pour les installations réseau d\'entreprise.', en: 'For business network installations.' }],
  ['sw', 'Switch TP-Link TL-SG1016D 16 ports Gigabit', 48000, 33000, 'local', 5, { brand: 'TP-Link', condition: 'neuf', origin: '', warranty: 12, new_price: 0, kind: 'switch', color: '#334155', ports: 16,
    specs: S({ 'Ports': '16 Gigabit', 'Type': 'Non administrable' }), desc: 'Branchez et c\'est parti.', en: 'Plug and go.' }],
  ['sw', 'Switch Netgear GS108 8 ports – une prise HS', 9000, 4000, 'eu', 2, { defects: ['port_dead'], brand: 'Netgear', condition: 'correct', origin: 'Europe (France)', warranty: 1, new_price: 35000, kind: 'switch', color: '#2b3a55', ports: 8,
    specs: S({ 'Ports': '8 Gigabit (7 fonctionnent)' }), desc: 'Le port 8 ne marche pas, les 7 autres oui.', en: 'Port 8 does not work, the other 7 do.' }],
  ['ups', 'Onduleur APC Smart-UPS 1500 VA', 165000, 115000, 'usa', 2, { refurb: 1, brand: 'APC', condition: 'tres_bon', origin: 'USA', warranty: 6, new_price: 420000, kind: 'ups', color: '#1f2329',
    specs: S({ 'Puissance': '1 500 VA / 1 000 W', 'Autonomie': '15 min pour un PC et un écran', 'Batterie': 'Neuve' }), desc: 'Protège vos ordinateurs des coupures ENEO.', en: 'Protects your computers from ENEO power cuts.' }],
  ['acc', 'Chargeur rapide USB-C 20 W', 8000, 3500, 'local', 25, { brand: 'Générique', condition: 'neuf', origin: '', warranty: 1, new_price: 0, kind: 'charger', color: '#f5f5f5', specs: S({ 'Puissance': '20 W' }), desc: 'Compatible iPhone et Android.' }],
  ['acc', 'Coque silicone iPhone (tous modèles)', 5000, 1800, 'local', 40, { brand: 'Générique', condition: 'neuf', origin: '', warranty: 0, kind: 'charger', color: '#2a6fdb', specs: S({}), desc: 'Précisez le modèle à la commande.' }],
  ['acc', 'Verre trempé (pose offerte)', 3000, 800, 'local', 60, { brand: 'Générique', condition: 'neuf', origin: '', warranty: 0, kind: 'charger', color: '#d7e6f5', specs: S({}), desc: 'Posé gratuitement en boutique.' }],
];
const DESC_EN = {
  'iPhone 13 Pro 128 Go – Bleu Alpin': 'Excellent condition, 120 Hz screen, battery at 89%. Ready to use with any carrier.',
  'iPhone 12 64 Go – Noir': 'Good overall condition, a few marks on the back. A perfect first iPhone.',
  'iPhone 11 128 Go – Blanc': 'Refurbished in Belgium, recent battery.', 'iPhone XR 64 Go – Rouge': 'Last one in red.',
  'Samsung Galaxy S22 Ultra 256 Go – Noir': 'Like new, no marks. Unlocked US version.', 'Samsung Galaxy S21 128 Go – Violet': 'European dual-SIM version.',
  'Samsung Galaxy A54 128 Go – Lime': 'Almost new, still under warranty.', 'Google Pixel 7 128 Go – Neige': 'For photo lovers.',
  'MacBook Air M1 13" 8 Go / 256 Go – Gris sidéral': 'Silent, fast, a full day of battery.', 'MacBook Pro 2019 13" i5 / 8 Go / 256 Go': 'A few marks on the case.',
  'HP EliteBook 840 G6 i5 / 16 Go / 512 Go': 'The classic business laptop, ideal for office and students.', 'Dell Latitude 7490 i7 / 16 Go / 256 Go': 'Sturdy, new battery fitted.',
  'Lenovo ThinkPad T480 i5 / 8 Go / 256 Go': 'Tough, with two batteries for power cuts.', 'HP ProBook 450 G7 i3 / 8 Go / 256 Go': 'Big screen, small price.',
  'iPad 9e génération 64 Go Wi-Fi': 'Perfect for children and school.', 'Samsung Galaxy Tab A8 32 Go 4G': 'With a SIM card: internet everywhere.',
  'Samsung Smart TV 55" 4K Crystal UHD': 'Perfect picture, delivered and installed in Douala.', 'LG Smart TV 43" Full HD': 'Small mark on the frame, invisible from the front.',
  'PlayStation 5 Standard 825 Go + 1 manette': 'Tested with 3 games, fan cleaned.', 'PlayStation 4 Pro 1 To + 2 manettes': 'Comes with FIFA 23.',
  'Nintendo Switch OLED – Blanc': 'Like new, in its box.', 'AirPods Pro (2e génération)': 'New ear tips included.', 'Casque Bose QuietComfort 45': 'New ear cushions.',
  'Enceinte JBL Charge 5': 'Sound that lasts all evening.', 'Apple Watch Series 7 45 mm GPS': 'Free new strap.', 'AirPods 3e génération – neufs': 'Sealed box, never opened.',
  'iPhone X 64 Go – pour pièces': 'Working motherboard, ideal for a repairer.', 'Samsung Galaxy S10 128 Go – écran cassé': 'Powers on, screen needs replacing.',
  'MacBook Air 2017 13" – pour pièces': 'Screen, keyboard and case in good shape for parts.', 'Chargeur rapide USB-C 20 W': 'Works with iPhone and Android.',
  'Coque silicone iPhone (tous modèles)': 'Tell us your model when ordering.', 'Verre trempé (pose offerte)': 'Fitted free in store.',
};
const items = [];
for (const [c, name, price, cost, s, qty, w] of ITEMS) {
  const it = await post('/api/shop/items', { name, category_id: cats[c], retail_price: price, purchase_price: cost, supplier_id: sup[s], generate_barcode: true, min_stock: c === 'acc' ? 10 : 1, reorder_qty: c === 'acc' ? 30 : 2, quick: c === 'acc' ? 1 : 0, unit: 'u' });
  const cond = w.condition === 'neuf' ? 'neuf' : w.pieces ? 'pieces' : w.refurb ? 'reconditionne' : 'occasion';
  await put(`/api/shop/web/items/${it.id}`, { published: true, featured: !!w.featured, brand: w.brand, condition: cond, grade: ['neuf', 'pieces'].includes(cond) ? '' : w.condition, defects: w.defects || [],
    description_en: w.en || DESC_EN[name] || '', origin: w.origin, warranty_months: w.warranty, new_price: w.new_price || 0,
    description: w.desc, specs: w.specs, photos: photosFor(w.kind, w.color, w), defect_photos: defectShotsFor(w.defects) });
  items.push({ ...it, price, cost, qty, s, c });
}
// Stock arrives through supplier orders (creates the supplier bills in Compta)
const bySup = {};
for (const it of items) (bySup[it.s] ||= []).push(it);
for (const list of Object.values(bySup)) {
  const po = await post('/api/shop/purchase-orders', { supplier_id: sup[list[0].s], store_id: shopStore.id, send: true, lines: list.map((it) => ({ product_id: it.id, qty: it.qty + 2, unit_cost: it.cost })) });
  await post(`/api/shop/purchase-orders/${po.id}/receive`, { supplier_ref: `INV-${po.number.slice(-4)}`, lines: po.lines.map((l) => ({ line_id: l.id, qty: l.qty })) });
}

// Loyal customers
const custs = [];
for (const [name, phone] of [['Jean-Paul Mbarga', '699223344'], ['Aïcha Bello', '655667788'], ['Christelle Ekambi', '690456123'], ['Cabinet Ndoumbè & Associés', '677112233'], ['Patrick Fotso', '696112244']]) {
  custs.push(await post('/api/shop/customers', { name, phone }));
}

// Two weeks at the till: a few high-value sales a day, then the extra units sold
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const reg = (await get('/api/shop/meta')).registers.find((r) => r.store_id === shopStore.id);
const big = () => items.filter((i) => i.c !== 'acc');
const acc = items.filter((i) => i.c === 'acc');
const sold = {};
let lastSess = null;
const methods = ['cash', 'cash', 'mtn_momo', 'mtn_momo', 'orange_money', 'card'];
for (let day = 13; day >= 0; day--) {
  const date = new Date(Date.now() - day * 864e5).toISOString().slice(0, 10);
  if (new Date(date).getUTCDay() === 0) continue; // closed on Sunday
  await login(day % 2 ? 'caisse@teknons.cm' : email);
  const sess = await post('/api/shop/sessions', { register_id: reg.id, opening_float: 50000 }); lastSess = sess;
  const ids = [];
  for (let k = rnd(day === 0 ? 5 : 3, day === 0 ? 7 : 7); k > 0; k--) {
    const lines = [];
    if (Math.random() < 0.55) { // one device, extra units only (each listed article keeps its stock)
      const it = pick(big().filter((i) => (sold[i.id] || 0) < 2));
      if (it) { lines.push({ product_id: it.id, qty: 1 }); sold[it.id] = (sold[it.id] || 0) + 1; }
    }
    for (const a of acc) if (Math.random() < 0.15) lines.push({ product_id: a.id, qty: 1 });
    if (!lines.length) continue;
    const total = lines.reduce((t, l) => t + l.qty * items.find((i) => i.id === l.product_id).price, 0);
    const m = pick(methods); const cu = Math.random() < 0.4 ? pick(custs) : null;
    try {
      const done = await post('/api/shop/sales', { session_id: sess.id, customer_id: cu?.partner_id, lines, payments: m === 'cash' ? [{ method: 'cash', amount: Math.ceil(total / 5000) * 5000 }] : [{ method: m, amount: total, reference: m === 'card' ? '' : `MP${rnd(10000000, 99999999)}` }] });
      ids.push(done.id);
    } catch (e) { /* skip */ }
  }
  for (const id of ids) {
    const t = `${date}T${String(rnd(8, 18)).padStart(2, '0')}:${String(rnd(0, 59)).padStart(2, '0')}:${String(rnd(0, 59)).padStart(2, '0')}.000Z`;
    db.run('UPDATE shop_sales SET created_at = ? WHERE id = ?', t, id); db.run('UPDATE shop_customer_moves SET at = ? WHERE sale_id = ?', t, id);
  }
  if (day === 0) continue; // today's till is still open
  const sum = await get(`/api/shop/sessions/${sess.id}`);
  const expected = sum.summary?.cash?.expected ?? sum.cash?.expected ?? 0;
  const closed = await post(`/api/shop/sessions/${sess.id}/close`, { counted_cash: expected });
  db.run('UPDATE shop_sessions SET opened_at = ?, closed_at = ? WHERE id = ?', `${date}T07:30:00.000Z`, `${date}T18:45:00.000Z`, sess.id);
  if (closed?.session?.entry_id) db.run('UPDATE journal_entries SET date = ? WHERE id = ?', date, closed.session.entry_id);
}

// Online orders, placed through the public store exactly as a customer would
await login(email);
const store = await pub('GET', '/api/store/info');
const byName = (s) => store.items.find((i) => i.name.startsWith(s));
const orders = [
  ['Serge Nkoulou', '677889900', 'city', 'Bonamoussadi, carrefour Kotto, immeuble bleu', 'mtn_momo', ['HP EliteBook'], 'delivered', 9],
  ['Marie-Claire Essomba', '691234567', 'pickup', '', 'cod', ['iPhone 11', 'Coque'], 'delivered', 6],
  ['Ets Kamga Services', '699887766', 'city', 'Bali, rue Gallieni, 2e étage', 'orange_money', ['Dell Latitude', 'Dell Latitude'], 'delivered', 4],
  ['Rodrigue Tchinda', '650112233', 'city', 'Bonapriso, près de l\'ambassade de France', 'mtn_momo', ['iPad 9'], 'delivered', 3],
  ['Linda Ngo Bassa', '656778899', 'city', 'Makepe, BEAC', 'cod', ['Samsung Galaxy A54'], 'cancelled', 2],
  ['Hervé Mballa', '678554433', 'city', 'Logbessou, après le marché', 'mtn_momo', ['Samsung Smart TV 55'], 'shipped', 1],
  ['Sandrine Owona', '697001122', 'pickup', '', 'cod', ['AirPods Pro', 'Chargeur rapide'], 'confirmed', 0],
  ['Boris Ekotto', '670998877', 'city', 'Deido, rue des écoles', 'orange_money', ['MacBook Air M1'], 'new', 0],
  ['Fatima Abdou', '655443322', 'city', 'Bonapriso, rue Njo-Njo', 'cod', ['iPhone 13 Pro', 'Verre trempé'], 'new', 0],
];
const SPOT = { Bonamoussadi: [4.0917, 9.7454], Bali: [4.0435, 9.6966], Makepe: [4.0784, 9.7393], Logbessou: [4.1072, 9.7697], Deido: [4.0612, 9.7086], Bonapriso: [4.0303, 9.6945] };
const dayIso = (k) => new Date(Date.now() + 3600e3 + k * 864e5).toISOString().slice(0, 10);
let oi = 0;
for (const [name, phone, delivery, address, pay, names, status, daysAgo] of orders) {
  const [area, ...rest] = address.split(', '); const landmark = rest.join(', ');
  const open = ['new', 'confirmed', 'shipped'].includes(status); const k = oi++;
  const when = open ? { wanted_date: dayIso(status === 'shipped' ? 0 : status === 'confirmed' ? 0 : 1), wanted_time: ['10:00', '15:30', '17:00', '11:30', '14:00'][k % 5] } : {};
  const pos = SPOT[area] && k % 2 === 0 ? { lat: SPOT[area][0], lng: SPOT[area][1] } : {};
  const counts = {}; for (const n of names) { const it = byName(n); counts[it.id] = (counts[it.id] || 0) + 1; }
  const o = await pub('POST', '/api/store/orders', { name, phone, delivery, area: delivery === 'other' ? rest[0] || area : area, landmark: delivery === 'other' ? rest.slice(1).join(', ') : landmark, ...when, ...(delivery === 'pickup' ? {} : pos), lang: name === 'Boris Ekotto' ? 'en' : 'fr', city: delivery === 'other' ? 'Yaoundé' : 'Douala', payment_method: pay, lines: Object.entries(counts).map(([product_id, qty]) => ({ product_id: Number(product_id), qty })) });
  if (pay !== 'cod' && status !== 'cancelled') {
    // paid to the shop's merchant number; the newest one is still waiting for the shop's check
    await pub('POST', `/api/store/orders/${o.token}/declare`, { provider: pay, phone, tx: pay === 'orange_money' ? `MP${String(260000 + k * 7919).slice(0, 6)}.${1000 + k * 37}.A${10000 + k * 113}` : String(8000000000 + k * 104729) });
  }
  const row = db.get('SELECT id FROM shop_web_orders WHERE token = ?', o.token);
  if (pay !== 'cod' && status !== 'cancelled' && status !== 'new') await post(`/api/shop/web/orders/${row.id}/payment`, { received: true });
  const steps = { new: [], confirmed: ['confirmed'], shipped: ['confirmed', 'shipped'], delivered: ['confirmed', 'shipped', 'delivered'], cancelled: ['cancelled'] }[status];
  for (const st of steps) await post(`/api/shop/web/orders/${row.id}/status`, { status: st, payment_method: 'cash' });
  if (daysAgo) {
    const t = new Date(Date.now() - daysAgo * 864e5 - rnd(1, 6) * 3600e3).toISOString();
    db.run('UPDATE shop_web_orders SET created_at = ?, updated_at = ?, wanted_date = ?, wanted_time = ? WHERE id = ?', t, t, new Date(Date.parse(t) + 20 * 3600e3).toISOString().slice(0, 10), '16:00', row.id);
    const sid = db.get('SELECT sale_id FROM shop_web_orders WHERE id = ?', row.id).sale_id;
    if (sid) db.run('UPDATE shop_sales SET created_at = ? WHERE id = ?', new Date(Date.parse(t) + 20 * 3600e3).toISOString(), sid);
  } else {
    const t = new Date(Date.now() - rnd(1, 5) * 3600e3).toISOString();
    db.run('UPDATE shop_web_orders SET created_at = ?, updated_at = ? WHERE id = ?', t, t, row.id);
  }
}
// ---------- Marketplace: promotions, deal of the day, promo codes, accounts, reviews, questions and offers ----------
await login(email);
const dayStr = (k) => new Date(Date.now() + 3600e3 + k * 864e5).toISOString().slice(0, 10);
const info0 = await pub('GET', '/api/store/info');
const itemBy = (s) => info0.items.find((i) => i.name.startsWith(s));
// Flash sales: till promotions with an end date, shown online with a countdown
for (const [n, pctOff, days] of [['Samsung Odyssey', 15, 1], ['Enceinte JBL', 12, 2], ['Rode NT-USB', 10, 1], ['Lenovo ThinkPad T480', 10, 2], ['Barre de son Samsung', 12, 1], ['Point d\'accès TP-Link', 10, 2], ['Casque Bose', 15, 1]]) {
  const it = itemBy(n); if (!it) continue;
  await post('/api/shop/promos', { name: `Vente flash ${n}`, kind: 'percent', product_id: it.id, value: pctOff, start_date: dayStr(-1), end_date: dayStr(days) });
}
// Deal of the day, ending tomorrow night
const dealIt = itemBy('Samsung Galaxy S22 Ultra');
await put('/api/shop/web/deal', { product_id: dealIt.id, price: 349000, hours: 24 });
db.run('UPDATE shop_web_settings SET deal_ends_at = ? WHERE company_id = ?', `${dayStr(1)}T21:59:00.000Z`, companyId);
// Promo codes
await post('/api/shop/web/codes', { code: 'NOEL10', label: 'Fêtes de fin d\'année : 10 % dès 100 000 FCFA', kind: 'percent', value: 10, min_total: 100000, ends_on: dayStr(10) });
await post('/api/shop/web/codes', { code: 'BIENVENUE', label: 'Première commande : 5 000 FCFA dès 50 000 FCFA', kind: 'amount', value: 5000, min_total: 50000 });

// Customer accounts (phone number + SMS code; in the demo the code comes back on screen)
async function sc(method, p, body, token) {
  const res = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Store-Token': token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => null);
  if (res.status >= 300) throw new Error(`${method} ${p} → ${res.status} ${JSON.stringify(data)}`);
  return data;
}
const tokens = {};
async function account(name, phone) {
  if (tokens[phone]) return tokens[phone];
  const st = await sc('POST', '/api/store/auth/start', { phone });
  return (tokens[phone] = (await sc('POST', '/api/store/auth/verify', { phone, code: st.demo_code, name })).token);
}
// A till purchase so that the review is a verified purchase
async function tillBuy(name, phone, it, daysAgo) {
  let pid = db.get("SELECT p.id FROM partners p JOIN shop_customers c ON c.partner_id = p.id WHERE p.company_id = ? AND substr(REPLACE(p.phone, ' ', ''), -9) = ?", companyId, phone.slice(-9))?.id;
  if (!pid) pid = (await post('/api/shop/customers', { name, phone })).partner_id;
  const done = await post('/api/shop/sales', { session_id: lastSess.id, customer_id: pid, lines: [{ product_id: it.id, qty: 1 }], payments: [{ method: 'cash', amount: Math.ceil((it.list_price || it.price) / 5000) * 5000 }] });
  const t = new Date(Date.now() - daysAgo * 864e5 - rnd(2, 8) * 3600e3).toISOString();
  db.run('UPDATE shop_sales SET created_at = ? WHERE id = ?', t, done.id); db.run('UPDATE shop_customer_moves SET at = ? WHERE sale_id = ?', t, done.id);
}
const backdate = (pid, prod, kind, daysAgo) => db.run('UPDATE shop_web_reviews SET created_at = ? WHERE id = (SELECT MAX(id) FROM shop_web_reviews WHERE partner_id = ? AND product_id = ? AND kind = ?)',
  new Date(Date.now() - daysAgo * 864e5 - rnd(1, 9) * 3600e3).toISOString(), pid, prod, kind);
const partnerOf = (phone) => db.get("SELECT id FROM partners WHERE company_id = ? AND substr(REPLACE(phone, ' ', ''), -9) = ? ORDER BY id LIMIT 1", companyId, phone.slice(-9)).id;
const lastId = (kind) => db.get('SELECT MAX(id) id FROM shop_web_reviews WHERE company_id = ? AND kind = ?', companyId, kind).id;

// [name, phone, item, stars, comment, days ago, till purchase first?, shop reply]
const REVIEWS = [
  ['Serge Nkoulou', '677889900', 'HP EliteBook', 5, 'Livré à Bonamoussadi le jour même, ordinateur comme neuf. La batterie tient toute la journée de cours.', 7, false, 'Merci Serge ! Bonne rentrée.'],
  ['Jean-Paul Mbarga', '699223344', 'HP EliteBook', 5, 'Deuxième que j\'achète ici pour le bureau. Rien à dire.', 10, true],
  ['Christelle Ekambi', '690456123', 'HP EliteBook', 4, 'Très bon PC. Le clavier AZERTY rétroéclairé est un vrai plus. Une petite rayure sous l\'appareil mais c\'était indiqué.', 5, true],
  ['Marie-Claire Essomba', '691234567', 'iPhone 11', 5, 'Batterie à 91 % comme promis, débloqué, fonctionne avec ma puce Orange.', 5, false, 'Merci Marie-Claire, profitez-en bien !'],
  ['Ets Kamga Services', '699887766', 'Dell Latitude', 4, 'Deux machines pour nos secrétaires, solides. Livraison un peu en retard (1 h).', 3, false, 'Désolés pour le retard, le livreur était bloqué à Ndokotti. Merci de votre confiance.'],
  ['Rodrigue Tchinda', '650112233', 'iPad 9', 5, 'Mon fils l\'utilise pour l\'école, il est parfait.', 2, false],
  ['Aïcha Bello', '655667788', 'iPhone 13 Pro', 5, 'Écran parfait, Face ID marche. Je recommande cette boutique, tout est écrit honnêtement.', 9, true],
  ['Patrick Fotso', '696112244', 'iPhone 13 Pro', 4, 'Très bon état. J\'aurais aimé un chargeur dans la boîte.', 4, true, 'Merci Patrick ! Le chargeur 20 W est à 8 000 FCFA en boutique, on vous l\'offre à moitié prix sur présentation de ce message.'],
  ['Cabinet Ndoumbè & Associés', '677112233', 'Dell P2419H', 5, 'Six écrans pour le cabinet, tous impeccables et réglables en hauteur.', 8, true],
  ['Kevin Tchoumi', '651223344', 'Dell P2419H', 5, 'Parfait en double écran avec mon portable.', 3, true],
  ['Estelle Nguimfack', '699554433', 'Routeur Wi-Fi 6', 5, 'Enfin un Wi-Fi qui couvre toute la maison à Makepe. Configuré en 10 minutes avec leur aide sur WhatsApp.', 6, true, 'Avec plaisir Estelle !'],
  ['Yannick Ewane', '675889911', 'Routeur Wi-Fi 6', 4, 'Bonne portée, bon prix.', 2, true],
  ['Jean-Paul Mbarga', '699223344', 'HP EliteDesk', 5, 'Installé dans notre cybercafé, rapides et silencieux.', 11, true],
  ['Kevin Tchoumi', '651223344', 'HP EliteDesk', 4, 'Bon rapport qualité prix.', 4, true],
  ['Église Évangélique de Bonabéri', '694556677', 'Vidéoprojecteur Epson', 5, 'Image lumineuse même en journée pour le culte. Lampe presque neuve comme annoncé.', 12, true, 'Que Dieu vous bénisse, merci !'],
  ['Église Évangélique de Bonabéri', '694556677', 'Micro Shure SM58', 5, 'Le son est clair, la chorale est ravie.', 12, true],
  ['Yannick Ewane', '675889911', 'Micro Shure SM58', 4, 'Original, testé devant moi.', 6, true],
  ['Christelle Ekambi', '690456123', 'Samsung Smart TV 55', 5, 'Installée chez moi par le livreur, image superbe.', 13, true],
  ['Aïcha Bello', '655667788', 'Enceinte JBL', 4, 'Très bon son, tient une soirée entière.', 7, true],
  ['Estelle Nguimfack', '699554433', 'Point d\'accès Ubiquiti', 5, 'Installé au plafond de notre boutique, le Wi-Fi passe partout.', 5, true],
  ['Patrick Fotso', '696112244', 'Imprimante multifonction HP', 5, 'Imprime vite, recto verso, toner neuf. Parfait pour le bureau.', 9, true],
];
for (const [name, phone, n, stars, body, daysAgo, till, reply] of REVIEWS) {
  const it = itemBy(n); if (!it) { console.warn('no item', n); continue; }
  try {
    if (till) await tillBuy(name, phone, it, daysAgo + 1);
    const tok = await account(name, phone);
    await sc('POST', `/api/store/items/${it.id}/reviews`, { kind: 'review', rating: stars, body }, tok);
    backdate(partnerOf(phone), it.id, 'review', daysAgo);
    if (reply) await post(`/api/shop/web/reviews/${lastId('review')}`, { reply });
  } catch (e) { console.warn('review skipped:', n, e.message); }
}
// Questions and comments on articles
const QUESTIONS = [
  ['Ibrahim Moussa', '698776655', 'iPhone 12', 'Est-ce qu\'il prend deux puces ? Et la batterie tient combien de temps ?', 'Bonjour Ibrahim, une puce physique + une eSIM. La batterie tient une journée normale (84 %).', 2],
  ['Grace Ngo Mbe', '657112299', 'MacBook Air M1', 'Vous pouvez installer Word et Excel avant la livraison ?', 'Oui, nous installons Microsoft 365 ou LibreOffice gratuitement avant la livraison.', 1],
  ['Hervé Mballa', '678554433', 'Switch Cisco', 'Il est livré avec la configuration de base ou il faut un technicien ?', 'Réinitialisé usine. Notre technicien peut le configurer sur place à Douala (10 000 FCFA).', 3],
  ['Linda Ngo Bassa', '656778899', 'Modem 4G Huawei', 'Ça marche avec une puce Camtel ?', 'Oui, il est débloqué : MTN, Orange et Camtel.', 1],
  ['Paul Essama', '693445566', 'Vidéoprojecteur Epson', 'Vous louez aussi pour un mariage le week-end ?', null, 0],
  ['Ibrahim Moussa', '698776655', 'PlayStation 5', 'La manette a-t-elle du drift ?', null, 0],
];
for (const [name, phone, n, body, reply, daysAgo] of QUESTIONS) {
  const it = itemBy(n); if (!it) { console.warn('no item', n); continue; }
  try {
    const tok = await account(name, phone);
    await sc('POST', `/api/store/items/${it.id}/reviews`, { kind: 'question', body }, tok);
    backdate(partnerOf(phone), it.id, 'question', daysAgo);
    if (reply) await post(`/api/shop/web/reviews/${lastId('question')}`, { reply });
  } catch (e) { console.warn('question skipped:', n, e.message); }
}
// Price offers in the comments: some waiting for the shop, one accepted, one refused
const OFFERS = [
  ['Paul Essama', '693445566', 'MacBook Pro 2019', 270000, 'Je paie en espèces aujourd\'hui si vous acceptez.', 'accepted', 'D\'accord à 270 000 FCFA, le prix vous attend dans votre panier.'],
  ['Grace Ngo Mbe', '657112299', 'iPhone 12', 150000, 'C\'est mon budget max.', 'refused', 'Désolés, notre meilleur prix est 205 000 FCFA. Regardez l\'iPhone XR à 115 000 FCFA.'],
  ['Kevin Tchoumi', '651223344', 'Samsung Galaxy S21', 170000, 'Possible à 170 000 ?', 'pending'],
  ['Linda Ngo Bassa', '656778899', 'HP ProBook', 120000, '', 'pending'],
  ['Hervé Mballa', '678554433', 'Canon i-SENSYS', 190000, 'Pour notre imprimerie à Akwa.', 'pending'],
];
for (const [name, phone, n, price, body, status, reply] of OFFERS) {
  const it = itemBy(n); if (!it) { console.warn('no item', n); continue; }
  try {
    const tok = await account(name, phone);
    await sc('POST', `/api/store/items/${it.id}/reviews`, { kind: 'offer', offer_price: price, body }, tok);
    backdate(partnerOf(phone), it.id, 'offer', status === 'pending' ? 0 : 1);
    if (status !== 'pending') await post(`/api/shop/web/reviews/${lastId('offer')}`, { offer_status: status, reply });
  } catch (e) { console.warn('offer skipped:', n, e.message); }
}
// Favourites for a couple of accounts
for (const [phone, names] of [['693445566', ['MacBook Pro 2019', 'iPhone 13 Pro', 'Vidéoprojecteur Epson']], ['698776655', ['PlayStation 5', 'iPhone 12']]]) {
  for (const n of names) { const it = itemBy(n); if (it) await sc('POST', `/api/store/favorites/${it.id}`, { on: true }, tokens[phone]); }
}
// Customer chats about one article (the shop sees which item each one is about)
const pid = (phone) => db.get("SELECT id FROM partners WHERE company_id = ? AND substr(REPLACE(REPLACE(phone, ' ', ''), '+', ''), -9) = ?", companyId, phone.slice(-9)).id;
for (const [name, phone, item, msgs, minsAgo] of [
  ['Arlette Mbida', '691445566', 'MacBook Air M1', [['c', 'Bonsoir, le MacBook Air M1 est toujours disponible ? La batterie tient combien de temps ?'], ['s', 'Bonsoir Arlette, oui il est disponible. Batterie à 91 %, environ 12 h en bureautique. Vous pouvez passer le voir à Bonabéri.'], ['c', 'Merci, je passe samedi matin.']], 300],
  ['Junior Fotso', '677556644', 'Imprimante multifonction HP', [['c', 'Elle imprime en couleur ? Vous livrez à Makepe ?'], ['call', '']], 25],
  ['Grace Ngo', '655778899', 'iPhone 12', [['c', 'Bonjour, je peux voir la rayure de l\'écran de plus près ?']], 8],
]) {
  const tk = await account(name, phone); const it = byName(item);
  for (const [who, body] of msgs) {
    if (who === 'c') await sc('POST', `/api/store/chat/${it.id}`, { body }, tk);
    else if (who === 'call') await sc('POST', `/api/store/call/${it.id}`, {}, tk);
    else await post(`/api/shop/web/chats/${pid(phone)}/${it.id}`, { body });
  }
  const t0 = Date.now() - minsAgo * 60e3;
  db.all('SELECT id FROM shop_web_chat WHERE product_id = ? AND partner_id = ? ORDER BY id', it.id, pid(phone))
    .forEach((m, i) => db.run('UPDATE shop_web_chat SET created_at = ?, read_at = CASE WHEN sender = \'customer\' AND ? = 0 THEN ? ELSE read_at END WHERE id = ?', new Date(t0 + i * 6 * 60e3).toISOString(), minsAgo < 60 ? 1 : 0, new Date(t0 + i * 6 * 60e3 + 60e3).toISOString(), m.id));
}
db.run('DELETE FROM shop_web_sessions WHERE company_id = ?', companyId);
// Only what still needs the team stays unread: new orders, pending offers, unanswered questions, low stock
db.run('UPDATE alerts SET read = 1 WHERE company_id = ?', companyId);
db.run("UPDATE alerts SET read = 0 WHERE company_id = ? AND kind = 'web_order' AND entity_id IN (SELECT id FROM shop_web_orders WHERE status = 'new')", companyId);
db.run("UPDATE alerts SET read = 0 WHERE company_id = ? AND kind = 'web_review' AND entity_id IN (SELECT id FROM shop_web_reviews WHERE (kind = 'offer' AND offer_status = 'pending') OR (kind = 'question' AND reply = ''))", companyId);
db.run("UPDATE alerts SET read = 0 WHERE company_id = ? AND kind = 'low_stock'", companyId);
db.run("UPDATE alerts SET read = 0 WHERE company_id = ? AND kind = 'web_chat' AND title NOT LIKE '%Arlette%'", companyId);
db.run("UPDATE alerts SET read = 0 WHERE company_id = ? AND kind = 'web_pay_check' AND entity_id IN (SELECT id FROM shop_web_orders WHERE payment_status = 'pending')", companyId);

const stats = db.get("SELECT COUNT(*) n, SUM(total) v FROM shop_sales WHERE company_id = ? AND status = 'completed' AND kind = 'sale'", companyId);
console.log(`Demo electronics shop "${SHOP}": ${items.length} articles · ${stats.n} sales · ${stats.v} FCFA · ${orders.length} online orders`);
app.server.closeAllConnections?.();
app.server.close();
process.exit(0);
