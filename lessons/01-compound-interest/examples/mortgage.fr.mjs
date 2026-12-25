// Un prêt hypothécaire de 400 000 $ à 5 %, composé semestriellement, sur 25 ans.
import { mortgageMonthlyRate, payment, amortization } from "../interest.mjs";

const P = 400000, j = 0.05, ans = 25;
const i = mortgageMonthlyRate(j);          // (1 + j/2)^(1/6) - 1
const n = 12 * ans;
const c = payment(P, i, n);

const $ = x => x.toLocaleString("fr-CA", { style: "currency", currency: "CAD" });
const virgule = (x, d) => x.toFixed(d).replace(".", ",");
console.log("Taux mensuel :", virgule(100 * i, 5), "%  (et non", virgule(100 * j / 12, 5), "%)");
console.log("Versement mensuel :", $(c));
console.log("Intérêts payés en tout :", $(n * c - P));

// Le tableau d'amortissement, résumé par année.
const rows = amortization(P, i, n);
console.log("\nannée   intérêts de l'année   capital de l'année   solde à la fin");
for (let a = 1; a <= ans; a++) {
  const year = rows.slice(12 * (a - 1), 12 * a);
  const int = year.reduce((s, r) => s + r.interest, 0), cap = year.reduce((s, r) => s + r.principal, 0);
  if ([1, 5, 10, 15, 20, 25].includes(a)) console.log(String(a).padStart(5), $(int).padStart(21), $(cap).padStart(20), $(year.at(-1).balance).padStart(16));
}
