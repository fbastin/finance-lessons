// A force of interest that varies: δ(t) = 3% + 1% × t, for 5 years.
import { accumulate, equivalentForce } from "../interest.mjs";

const delta = t => 0.03 + 0.01 * t;     // also try t => 0.04 + 0.02 * Math.sin(t)
const T = 5;

console.log("Accumulation factor, Simpson's rule:", accumulate(delta, T));
console.log("Closed form exp(0.15 + 0.125):      ", Math.exp(0.275));
const d = equivalentForce(delta, T);
console.log("Equivalent constant force:", (100 * d).toFixed(4) + "%");
console.log("Equivalent effective annual rate:", (100 * Math.expm1(d)).toFixed(4) + "%");
