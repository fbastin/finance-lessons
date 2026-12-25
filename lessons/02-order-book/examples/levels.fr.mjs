// Le même carnet, vu avec trois degrés de détail, puis deux ordres qui changent ses niveaux.
import { detailedBook, cumulativeDepth, levelReached } from "../book.mjs";

const carnet = detailedBook();   // les prix sont en cents

console.log("Niveau 1, le meilleur prix de chaque côté [prix, quantité]");
console.log("  achat", carnet.depth("buy")[0], " vente", carnet.depth("sell")[0]);
console.log("Niveau 2, la quantité totale à chaque prix");
console.log("  vente", carnet.depth("sell"));
console.log("Niveau 3, chaque ordre, dans l'ordre de la file");
console.log("  vente", carnet.queues("sell"));

const ventes = carnet.depth("sell");
console.log("Profondeur cumulée à la vente :", cumulativeDepth(ventes));
for (const Q of [300, 301, 1000]) {
  console.log(`Un achat de ${Q} actions va jusqu'au niveau ${levelReached(ventes, Q)}`);
}

// Un vendeur se place dans la fourchette : il crée un nouveau premier niveau.
carnet.limit("sell", 1000, 100, "nouveau");
console.log("Après une vente à 10,00 $ :", carnet.depth("sell").slice(0, 3));
// Un achat de 400 actions vide les deux premiers niveaux : ils disparaissent.
carnet.market("buy", 400);
console.log("Après un achat de 400     :", carnet.depth("sell").slice(0, 3));
