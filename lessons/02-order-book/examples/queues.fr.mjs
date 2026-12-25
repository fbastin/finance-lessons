// La course des deux files : laquelle se vide en premier?
import { probUp, probUpLimit, simulateRaces } from "../book.mjs";

const courses = 20000;
const f = x => x.toFixed(4).replace(".", ",").padStart(11);

console.log("achat vente  simulation     exacte  arctangente  proportion");
for (const [n, p] of [[5, 5], [6, 4], [8, 2], [2, 8]]) {
  const sim = simulateRaces({ n, p, races: courses });
  console.log(String(n).padStart(5), String(p).padStart(5),
    f(sim.probUp), f(probUp(n, p)), f(probUpLimit(n, p)), f(n / (n + p)));
}
console.log("Erreur type de la simulation : au plus", (0.5 / Math.sqrt(courses)).toFixed(4).replace(".", ","));
