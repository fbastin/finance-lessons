// From prices to simple returns and log returns.
import { simpleReturns, logReturns, arithmeticMean, geometricMean } from "../means.mjs";

const prices = [100, 112, 103, 121, 118];
const R = simpleReturns(prices);   // R_t = P_t / P_{t-1} - 1
const r = logReturns(prices);      // r_t = ln(P_t / P_{t-1})

const pct = x => x.toLocaleString("en-CA", { style: "percent", minimumFractionDigits: 2 });
console.log("Simple returns:", R.map(pct).join("  "));
console.log("Log returns:   ", r.map(pct).join("  "));

// Log returns add up over time.
const sum = r.reduce((a, b) => a + b, 0);
console.log("Sum of the log returns:", sum);
console.log("ln(118 / 100):         ", Math.log(118 / 100));

// The mean of the log returns is ln(1 + R_G).
console.log("Mean of the log returns:", arithmeticMean(r));
console.log("ln(1 + R_G):            ", Math.log(1 + geometricMean(R)));
