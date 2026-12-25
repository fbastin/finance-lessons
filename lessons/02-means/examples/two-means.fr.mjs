// +50 %, puis -50 % : la moyenne arithmétique est nulle, et pourtant on perd de l'argent.
import { arithmeticMean, geometricMean, geometricApprox, wealthPath } from "../means.mjs";

// Les rendements simples, en décimales : 0.50 veut dire +50 %.
const R = [0.50, -0.50];

// Un rendement en pourcentage, à la française (12,34 %).
const pct = x => x.toLocaleString("fr-CA", { style: "percent", minimumFractionDigits: 2 });

console.log("Moyenne arithmétique R_A :", pct(arithmeticMean(R)));
console.log("Moyenne géométrique R_G  :", pct(geometricMean(R)));
console.log("Approximation R_A - s²/2 :", pct(geometricApprox(R)));
console.log("Richesse, en partant de 1000 $ :", wealthPath(R, 1000));

// Le rendement constant R_G redonne la même richesse finale.
const G = geometricMean(R);
console.log("1000 × (1 + R_G)² =", 1000 * (1 + G) ** 2);
