// A $400,000 mortgage at 5%, compounded half-yearly, over 25 years.
import { mortgageMonthlyRate, payment, amortization } from "../interest.mjs";

const P = 400000, j = 0.05, years = 25;
const i = mortgageMonthlyRate(j);          // (1 + j/2)^(1/6) - 1
const n = 12 * years;
const c = payment(P, i, n);

const $ = x => x.toLocaleString("en-CA", { style: "currency", currency: "CAD" });
console.log("Monthly rate:", (100 * i).toFixed(5) + "%  (not " + (100 * j / 12).toFixed(5) + "%)");
console.log("Monthly payment:", $(c));
console.log("Total interest paid:", $(n * c - P));

// The amortization table, summed up by year.
const rows = amortization(P, i, n);
console.log("\n year   interest of the year   principal of the year   balance at the end");
for (let y = 1; y <= years; y++) {
  const year = rows.slice(12 * (y - 1), 12 * y);
  const int = year.reduce((s, r) => s + r.interest, 0), cap = year.reduce((s, r) => s + r.principal, 0);
  if ([1, 5, 10, 15, 20, 25].includes(y)) console.log(String(y).padStart(5), $(int).padStart(22), $(cap).padStart(23), $(year.at(-1).balance).padStart(20));
}
