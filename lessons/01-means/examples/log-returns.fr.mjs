// Des prix aux rendements simples et aux log-rendements.
import { simpleReturns, logReturns, arithmeticMean, geometricMean } from "../means.mjs";

const prix = [100, 112, 103, 121, 118];
const R = simpleReturns(prix);   // R_t = P_t / P_{t-1} - 1
const r = logReturns(prix);      // r_t = ln(P_t / P_{t-1})

const pct = x => x.toLocaleString("fr-CA", { style: "percent", minimumFractionDigits: 2 });
console.log("Rendements simples :", R.map(pct).join("  "));
console.log("Log-rendements     :", r.map(pct).join("  "));

// Les log-rendements s'additionnent dans le temps.
const somme = r.reduce((a, b) => a + b, 0);
console.log("Somme des log-rendements :", somme);
console.log("ln(118 / 100)            :", Math.log(118 / 100));

// La moyenne des log-rendements est ln(1 + R_G).
console.log("Moyenne des log-rendements :", arithmeticMean(r));
console.log("ln(1 + R_G)                :", Math.log(1 + geometricMean(R)));
