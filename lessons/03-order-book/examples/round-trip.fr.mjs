// Acheter 1000 actions au marché, puis les revendre aussitôt.
import { lessonBook, averagePrice, quote } from "../book.mjs";

const Q = 1000;
const nombre = (x, d) => x.toFixed(d).replace(".", ",");
const carnet = lessonBook();
const { mid } = quote(carnet.depth("buy"), carnet.depth("sell"));
console.log("Milieu de la fourchette :", nombre(mid / 100, 2), "$");

const achats = carnet.market("buy", Q);
for (const t of achats) console.log(`  achat de ${t.qty} à ${nombre(t.price / 100, 2)} $`);
const ventes = carnet.market("sell", Q);
for (const t of ventes) console.log(`  vente de ${t.qty} à ${nombre(t.price / 100, 2)} $`);

const pa = averagePrice(achats), pv = averagePrice(ventes);
console.log("Prix moyen d'achat :", nombre(pa / 100, 4), "$");
console.log("Prix moyen de vente :", nombre(pv / 100, 4), "$");
console.log("Coût de l'aller-retour :", nombre((pa - pv) * Q / 100, 2), "$");
