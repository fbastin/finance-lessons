// A market of random orders: the average book, then the effect of a large order.
import { RandomFlow, meanWaiting } from "../flow.mjs";

const f = (x, d) => x.toFixed(d);

// More market orders, a wider spread.
console.log("   market orders/s       spread (¢)      waiting orders    theory");
for (const market of [1, 2, 4, 6]) {
  const sim = new RandomFlow({ rates: { market } });
  sim.run(100);            // let the book forget how it started
  sim.resetAverages();
  sim.run(3000);
  const { spread, waiting } = sim.averages;
  console.log(String(market).padStart(18), f(spread, 2).padStart(16), f(waiting, 1).padStart(19), f(meanWaiting(sim.rates), 1).padStart(9));
}

const n = 1000;
let jump = 0, later = 0;
for (let r = 1; r <= n; r++) {
  const sim = new RandomFlow({ seed: [r, 2, 3, 4, 5, 6] });
  sim.run(30);
  const before = sim.mid;
  sim.market("buy", 1000);
  jump += (sim.mid - before) / n;
  sim.run(10);
  later += (sim.mid - before) / n;
}
console.log("Buying 1,000 shares, on average over", n, "markets:");
console.log("  the mid-price jumps at once by", f(jump, 2), "¢; ten seconds later, it is still", f(later, 2), "¢ higher");
