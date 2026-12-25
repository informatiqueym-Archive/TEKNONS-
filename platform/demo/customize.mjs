// Final touches on the seeded demo database (argument: path to teknons.db).
// Optional: SHOP_NAME, SHOP_SHORT, SHOP_CITY, SHOP_ADDRESS, SHOP_PHONE give the demo the client's identity.
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(process.argv[2]);
// The simulated week sells a few items past their stock: show them as low, not negative.
db.exec(`UPDATE shop_stock SET qty = MAX(2, (SELECT CAST(min_stock / 3 AS INTEGER) FROM shop_items i WHERE i.product_id = shop_stock.product_id)) WHERE qty < 0`);
const { SHOP_NAME, SHOP_SHORT, SHOP_CITY, SHOP_ADDRESS, SHOP_PHONE } = process.env;
if (SHOP_NAME) {
  const short = SHOP_SHORT || SHOP_NAME;
  db.prepare(`UPDATE companies SET name = ?, invoice_footer = ?, city = COALESCE(?, city), address = COALESCE(?, address), phone = COALESCE(?, phone)`)
    .run(SHOP_NAME, `${SHOP_NAME} · ${SHOP_CITY || 'Douala'}`, SHOP_CITY || null, SHOP_ADDRESS || null, SHOP_PHONE || null);
  db.prepare(`UPDATE shop_stores SET name = REPLACE(name, 'Le Wouri', ?)`).run(short);
}
db.close();
