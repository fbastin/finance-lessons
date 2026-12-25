// Bringing amounts back to the present, and saving early.
import { presentValue, annuityFactor, accumulationFactor } from "../interest.mjs";

const $ = x => x.toLocaleString("en-CA", { style: "currency", currency: "CAD" });

// How much to invest today, at 4% a year, to have $20,000 in 10 years?
console.log("Present value of $20,000 in 10 years:", $(presentValue(20000, 0.04, 10)));

// $1,000,000 right now, or $50,000 a year for 25 years?
console.log("Present value of the 25 payments of $50,000:", $(50000 * annuityFactor(0.04, 25)));

// $200 a month, at 0.5% a month (6% compounded monthly), for 40 or 30 years.
for (const years of [40, 30]) {
  const n = 12 * years;
  console.log(`${years} years: ${$(200 * n)} paid in, ${$(200 * accumulationFactor(0.005, n))} at the end`);
}
