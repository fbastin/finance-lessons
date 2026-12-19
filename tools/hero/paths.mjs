// Writes the paths drawn on the picture of the list of lessons (hero.py): wealth paths of
// lesson 01's lognormal model, with their median and their expectation.
import { simulatePaths, lognormalTheory } from '../../lessons/01-means/means.mjs';

const mu = 0.07, sigma = 0.2, years = 30, steps = 12;   // monthly points, for smoother ink
const th = lognormalTheory(mu, sigma, 1);
// Monthly steps: log returns N(m/12, sigma^2/12), which add up to the yearly N(m, sigma^2).
// simulatePaths takes the expected simple return of a step: exp(m/12 + sigma^2/24) - 1.
const sd = sigma / Math.sqrt(steps);
const paths = simulatePaths({ mu: Math.expm1(th.m / steps + sd * sd / 2), sigma: sd, years: years * steps, paths: 36, seed: [2026, 12, 19, 7, 7, 7] });
const T = years * steps;
const median = Array.from({ length: T + 1 }, (_, t) => Math.exp(th.m * t / steps));
const mean = Array.from({ length: T + 1 }, (_, t) => (1 + mu) ** (t / steps));
console.log(JSON.stringify({ T, paths: paths.map(p => Array.from(p)), median, mean }));
