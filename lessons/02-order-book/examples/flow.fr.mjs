// Un marché d'ordres au hasard : le carnet moyen, puis l'effet d'un gros ordre.
import { RandomFlow, meanWaiting } from "../flow.mjs";

const f = (x, d) => x.toFixed(d).replace(".", ",");

// Plus d'ordres au marché, une fourchette plus large.
console.log("ordres au marché/s   fourchette (¢)   ordres en attente   théorie");
for (const market of [1, 2, 4, 6]) {
  const sim = new RandomFlow({ rates: { market } });
  sim.run(100);            // on laisse le carnet oublier son départ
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
console.log("Un achat de 1000 actions, en moyenne sur", n, "marchés :");
console.log("  le milieu monte aussitôt de", f(jump, 2), "¢ ; dix secondes plus tard, il est encore", f(later, 2), "¢ plus haut");
