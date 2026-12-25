// 10,000 investments over 30 years, with independent lognormal yearly returns:
// the expected final wealth and its median do not tell the same story.
import { simulatePaths, summarize, lognormalTheory } from "../means.mjs";

const mu = 0.07;       // expected simple return, per year: E[R] = 7 %
const sigma = 0.20;    // standard deviation of the yearly log return
const years = 30;
const n = 10000;

const paths = simulatePaths({ mu, sigma, years, paths: n });
const finals = paths.map(p => p[years]);   // final wealth, starting from 1
const sim = summarize(finals);
const th = lognormalTheory(mu, sigma, years);

console.log("                  simulation    theory");
console.log("Expected E[W]  ", sim.mean.toFixed(3).padStart(12), th.mean.toFixed(3).padStart(9));
console.log("Median of W    ", sim.median.toFixed(3).padStart(12), th.median.toFixed(3).padStart(9));
console.log("P(W < 1)       ", sim.probLoss.toFixed(3).padStart(12), th.probLoss.toFixed(3).padStart(9));
console.log("Typical growth per year: e^m - 1 =", Math.expm1(th.m).toFixed(4));
