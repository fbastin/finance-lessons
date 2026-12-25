// Trois vendeurs attendent dans le carnet. Qui vend en premier?
import { OrderBook } from "../book.mjs";

const dollars = cents => (cents / 100).toFixed(2).replace(".", ",") + " $";
const carnet = new OrderBook();

// Les prix sont en cents : 1001 veut dire 10,01 $.
carnet.limit("sell", 1002, 100, "Alice");   // arrive en premier, mais demande plus cher
carnet.limit("sell", 1001, 100, "Bruno");
carnet.limit("sell", 1001, 200, "Chloé");   // même prix que Bruno, arrivée après lui

// Un ordre d'achat au marché de 150 actions.
for (const t of carnet.market("buy", 150)) {
  console.log(`${t.with} vend ${t.qty} actions à ${dollars(t.price)}`);
}
console.log("Ventes encore en attente [prix, quantité] :", carnet.depth("sell"));

// Un ordre d'achat à cours limité : au plus 10,01 $. Ce qui n'est pas exécuté attend.
const trades = carnet.limit("buy", 1001, 250, "David");
console.log("David achète", trades.reduce((s, t) => s + t.qty, 0), "actions sur 250");
console.log("Achats en attente :", carnet.depth("buy"), " Ventes en attente :", carnet.depth("sell"));
