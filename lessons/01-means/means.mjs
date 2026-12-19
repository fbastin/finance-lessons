// Arithmetic and geometric means of returns, simple and log returns.
// Lesson 01, "Arithmetic or geometric mean?" Every function works in Node and in the browser.
// Returns are decimals: 0.05 means +5 %, -0.5 means -50 %.

import { MRG32k3a } from '../../lib/random.mjs';
import { normalCdf } from '../../lib/normal.mjs';

// ---------- one series ----------

// Simple returns from a price series: R_t = P_t / P_{t-1} - 1.
export function simpleReturns(prices) {
  const out = [];
  for (let t = 1; t < prices.length; t++) out.push(prices[t] / prices[t - 1] - 1);
  return out;
}

// Log returns from a price series: r_t = ln(P_t / P_{t-1}).
export function logReturns(prices) {
  const out = [];
  for (let t = 1; t < prices.length; t++) out.push(Math.log(prices[t] / prices[t - 1]));
  return out;
}

// From one to the other: r = ln(1 + R) and R = e^r - 1. log1p and expm1 keep their
// precision when R or r is tiny, where 1 + R would round it away.
export const toLog = R => Math.log1p(R);
export const toSimple = r => Math.expm1(r);

export function arithmeticMean(xs) {
  if (xs.length === 0) throw new Error('the mean of an empty series is not defined');
  let s = 0;
  for (const x of xs) s += x;
  return s / xs.length;
}

// Variance with divisor n: the variance of the series itself, the one in R_G ≈ R_A - s^2/2.
export function variance(xs) {
  const m = arithmeticMean(xs);
  let s = 0;
  for (const x of xs) s += (x - m) ** 2;
  return s / xs.length;
}

// The geometric mean of simple returns: the constant return that gives the same final
// wealth, (prod (1 + R_t))^(1/n) - 1. It is computed as exp(mean of ln(1 + R_t)) - 1:
// a product of many factors can overflow, a sum of logarithms does not.
export function geometricMean(returns) {
  for (const R of returns) {
    if (!(R > -1)) throw new Error(`a return of ${R} loses everything (or more): the geometric mean is not defined`);
  }
  return Math.expm1(arithmeticMean(returns.map(toLog)));
}

// The usual approximation of the geometric mean: R_A - s^2 / 2.
export function geometricApprox(returns) {
  return arithmeticMean(returns) - variance(returns) / 2;
}

// The wealth after each period, from w0: [w0, w0 (1 + R_1), w0 (1 + R_1)(1 + R_2), ...].
export function wealthPath(returns, w0 = 1) {
  const path = [w0];
  for (const R of returns) path.push(path[path.length - 1] * (1 + R));
  return path;
}

// ---------- a random model: independent lognormal returns ----------
//
// Each year, the log return r is normal, with mean m and standard deviation sigma.
// The model is set by the expected simple return mu = E[R] and sigma; then
// E[1 + R] = exp(m + sigma^2 / 2) = 1 + mu gives m = ln(1 + mu) - sigma^2 / 2.

export function logMeanFor(mu, sigma) {
  return Math.log1p(mu) - sigma * sigma / 2;
}

// What the model says about the wealth W_n after n years, from W_0 = 1.
export function lognormalTheory(mu, sigma, years) {
  const m = logMeanFor(mu, sigma);
  return {
    m,                                         // mean log return, per year
    mean: (1 + mu) ** years,                   // E[W_n]
    median: Math.exp(m * years),               // the median of W_n
    probLoss: sigma > 0 ? normalCdf(-m * Math.sqrt(years) / sigma) : (m < 0 ? 1 : 0),   // P(W_n < 1)
  };
}

// Simulates `paths` wealth paths over `years` years. Returns an array of paths, each
// an array of years + 1 wealths starting at 1. The same seed gives the same paths.
export function simulatePaths({ mu, sigma, years, paths, seed }) {
  const rng = new MRG32k3a(seed);
  const m = logMeanFor(mu, sigma);
  const out = [];
  for (let p = 0; p < paths; p++) {
    const path = new Float64Array(years + 1);
    path[0] = 1;
    let logW = 0;
    for (let t = 1; t <= years; t++) {
      logW += rng.normal(m, sigma);
      path[t] = Math.exp(logW);
    }
    out.push(path);
  }
  return out;
}

// The mean, the median and the share below 1 of a sample of final wealths.
export function summarize(values) {
  const sorted = Float64Array.from(values).sort();
  const n = sorted.length;
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  let below = 0;
  for (const v of sorted) if (v < 1) below++;
  return { mean: arithmeticMean(sorted), median, probLoss: below / n };
}
