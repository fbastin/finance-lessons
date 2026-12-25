// The race of the two queues: which one empties first?
import { probUp, probUpLimit, simulateRaces } from "../book.mjs";

const races = 20000;
const f = x => x.toFixed(4).padStart(11);

console.log("  bid   ask  simulation      exact   arctangent       share");
for (const [n, p] of [[5, 5], [6, 4], [8, 2], [2, 8]]) {
  const sim = simulateRaces({ n, p, races });
  console.log(String(n).padStart(5), String(p).padStart(5),
    f(sim.probUp), f(probUp(n, p)), f(probUpLimit(n, p)), f(n / (n + p)));
}
console.log("Standard error of the simulation: at most", (0.5 / Math.sqrt(races)).toFixed(4));
