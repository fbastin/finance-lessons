// Une force d'intérêt qui varie : δ(t) = 3 % + 1 % × t, pendant 5 ans.
import { accumulate, equivalentForce } from "../interest.mjs";

const delta = t => 0.03 + 0.01 * t;     // essayez aussi t => 0.04 + 0.02 * Math.sin(t)
const T = 5;

console.log("Facteur d'accumulation, méthode de Simpson :", accumulate(delta, T));
console.log("Forme exacte exp(0,15 + 0,125)            :", Math.exp(0.275));
const d = equivalentForce(delta, T);
const virgule = (x, k) => x.toFixed(k).replace(".", ",");
console.log("Force constante équivalente :", virgule(100 * d, 4), "%");
console.log("Taux effectif annuel équivalent :", virgule(100 * Math.expm1(d), 4), "%");
