// 10 000 placements de 30 ans, avec des rendements annuels indépendants et lognormaux :
// l'espérance de la richesse finale et sa médiane ne racontent pas la même histoire.
import { simulatePaths, summarize, lognormalTheory } from "../means.mjs";

const mu = 0.07;       // rendement simple espéré, par année : E[R] = 7 %
const sigma = 0.20;    // écart type du log-rendement annuel
const annees = 30;
const n = 10000;

const trajectoires = simulatePaths({ mu, sigma, years: annees, paths: n });
const finales = trajectoires.map(t => t[annees]);   // richesse finale, en partant de 1
const sim = summarize(finales);
const th = lognormalTheory(mu, sigma, annees);

console.log("                     simulation   théorie");
console.log("Espérance E[W]  ", sim.mean.toFixed(3).padStart(12), th.mean.toFixed(3).padStart(9));
console.log("Médiane de W    ", sim.median.toFixed(3).padStart(12), th.median.toFixed(3).padStart(9));
console.log("P(W < 1)        ", sim.probLoss.toFixed(3).padStart(12), th.probLoss.toFixed(3).padStart(9));
console.log("Croissance typique par année : e^m - 1 =", Math.expm1(th.m).toFixed(4));
