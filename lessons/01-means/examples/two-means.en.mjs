// +50 %, then -50 %: the arithmetic mean is zero, and yet money is lost.
import { arithmeticMean, geometricMean, geometricApprox, wealthPath } from "../means.mjs";

// Simple returns, as decimals: 0.50 means +50 %.
const R = [0.50, -0.50];

// A return as a percentage (12.34%).
const pct = x => x.toLocaleString("en-CA", { style: "percent", minimumFractionDigits: 2 });

console.log("Arithmetic mean R_A:", pct(arithmeticMean(R)));
console.log("Geometric mean R_G: ", pct(geometricMean(R)));
console.log("Approximation R_A - s²/2:", pct(geometricApprox(R)));
console.log("Wealth, starting from $1000:", wealthPath(R, 1000));

// The constant return R_G gives back the same final wealth.
const G = geometricMean(R);
console.log("1000 × (1 + R_G)² =", 1000 * (1 + G) ** 2);
