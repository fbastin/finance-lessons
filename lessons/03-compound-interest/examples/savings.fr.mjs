// Ramener des sommes au présent, et épargner tôt.
import { presentValue, annuityFactor, accumulationFactor } from "../interest.mjs";

const $ = x => x.toLocaleString("fr-CA", { style: "currency", currency: "CAD" });

// Combien placer aujourd'hui, à 4 % par année, pour avoir 20 000 $ dans 10 ans?
console.log("Valeur actuelle de 20 000 $ dans 10 ans :", $(presentValue(20000, 0.04, 10)));

// 1 000 000 $ tout de suite, ou 50 000 $ par année pendant 25 ans?
console.log("Valeur actuelle des 25 versements de 50 000 $ :", $(50000 * annuityFactor(0.04, 25)));

// 200 $ par mois, à 0,5 % par mois (6 % composé mensuellement), pendant 40 ou 30 ans.
for (const ans of [40, 30]) {
  const n = 12 * ans;
  console.log(`${ans} ans : ${$(200 * n)} versés, ${$(200 * accumulationFactor(0.005, n))} à la fin`);
}
