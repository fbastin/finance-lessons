// $10,000 at 6% a year: simple and compound interest, year by year.
import { simple, compound } from "../interest.mjs";

const P = 10000;     // the starting capital
const i = 0.06;      // the yearly rate: 0.06 means 6%
const years = 30;

const $ = x => x.toLocaleString("en-CA", { style: "currency", currency: "CAD" }).padStart(14);

console.log(" year        simple      compound   interest on interest");
for (const t of [0, 1, 2, 3, 5, 10, 20, years]) {
  const s = simple(P, i, t), c = compound(P, i, t);
  console.log(String(t).padStart(5), $(s), $(c), $(c - s));
}

// Each year's interest is the previous year's, multiplied by 1 + i.
for (const t of [1, 2, 3]) {
  console.log(`Interest of year ${t}:`, $(compound(P, i, t) - compound(P, i, t - 1)).trim());
}
