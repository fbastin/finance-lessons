// (1 + 1/m)^m tend vers e = 2,71828… quand on compose de plus en plus souvent.
import { effectiveRate, effectiveRateNaive } from "../interest.mjs";

const M = m => (m >= 1e6 ? "10^" + Math.log10(m) : String(m)).padStart(9);

console.log("        m   (1 + 1/m)^m");
for (const m of [1, 2, 4, 12, 52, 365, 8760, 1e6]) {
  console.log(M(m), (1 + effectiveRate(1, m)).toFixed(6));
}
console.log("        e  ", Math.E.toFixed(6));

// Le piège de la virgule flottante : avec un très grand m, 1 + j/m s'arrondit à 1.
const j = 0.06;
console.log("\n        m   (1 + j/m)^m - 1          exp(m log1p(j/m)) - 1");
for (const m of [1e6, 1e9, 1e12, 1e15]) {
  console.log(M(m), String(effectiveRateNaive(j, m)).padEnd(24), effectiveRate(j, m));
}
console.log("    e^j - 1 :", Math.expm1(j));
