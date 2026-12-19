// node --test : the lesson's formulas, its examples, and the simulation against the theory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  simpleReturns, logReturns, toLog, toSimple, arithmeticMean, variance, geometricMean,
  geometricApprox, wealthPath, logMeanFor, lognormalTheory, simulatePaths, summarize,
} from './means.mjs';

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} ${a} vs ${b}`);

test('+50 % then -50 %: the arithmetic mean is 0, the geometric mean is sqrt(0.75) - 1', () => {
  const R = [0.5, -0.5];
  assert.equal(arithmeticMean(R), 0);
  close(geometricMean(R), Math.sqrt(0.75) - 1, 1e-15);
  close(wealthPath(R).at(-1), 0.75, 1e-15);
  close(geometricApprox(R), -0.125, 1e-15);
});

test('+100 % then -50 %: back to the start, the geometric mean is 0', () => {
  const R = [1, -0.5];
  assert.equal(arithmeticMean(R), 0.25);
  close(geometricMean(R), 0, 1e-15);
});

test('the geometric mean gives the same final wealth as the series', () => {
  const R = [0.12, -0.08, 0.31, -0.22, 0.05, 0.17];
  const G = geometricMean(R);
  close((1 + G) ** R.length, wealthPath(R).at(-1), 1e-13);
});

test('R_G <= R_A, with equality for a constant series', () => {
  const series = [[0.1, 0.1, 0.1], [0.3, -0.1], [0.02, 0.5, -0.4, 0.07], [-0.9, 2]];
  for (const R of series) assert.ok(geometricMean(R) <= arithmeticMean(R) + 1e-15, String(R));
  close(geometricMean([0.07, 0.07, 0.07]), 0.07, 1e-15);
});

test('the mean of the log returns is ln(1 + R_G), and log returns add up', () => {
  const P = [100, 112, 103, 121, 118];
  const R = simpleReturns(P), r = logReturns(P);
  close(arithmeticMean(r), Math.log1p(geometricMean(R)), 1e-15);
  close(r.reduce((a, b) => a + b, 0), Math.log(P.at(-1) / P[0]), 1e-14);
  R.forEach((x, i) => close(toLog(x), r[i], 1e-15));
  r.forEach((x, i) => close(toSimple(x), R[i], 1e-15));
});

test('R_A - s^2/2 is close for small returns, far for large ones', () => {
  const small = [0.01, -0.005, 0.012, 0.003, -0.008];
  close(geometricApprox(small), geometricMean(small), 1e-6);
  // +100 % then -50 %: R_G = 0, but R_A - s^2/2 = 0.25 - 0.28125. The error is of order 3
  // (it comes from the skewness), so a symmetric series such as +50 %, -50 % hides it better.
  close(geometricApprox([1, -0.5]), -0.03125, 1e-15);
  close(geometricMean([1, -0.5]), 0, 1e-15);
});

test('variance divides by n', () => {
  assert.equal(variance([1, 3]), 1);
});

test('a loss of 100 % or more has no geometric mean', () => {
  assert.throws(() => geometricMean([0.2, -1]));
  assert.throws(() => geometricMean([0.2, -1.5]));
});

test('lognormal model: E[1 + R] = 1 + mu', () => {
  const mu = 0.08, sigma = 0.3, m = logMeanFor(mu, sigma);
  close(Math.exp(m + sigma ** 2 / 2), 1 + mu, 1e-15);
});

test('the simulation agrees with the theory', () => {
  const mu = 0.07, sigma = 0.2, years = 20, paths = 20000;
  const sims = simulatePaths({ mu, sigma, years, paths });
  const s = summarize(sims.map(p => p[years]));
  const th = lognormalTheory(mu, sigma, years);
  // ln W_n is normal with standard deviation sigma sqrt(n) ≈ 0.894; the standard error of
  // the sample mean of W_n is about sd(W_n) / sqrt(paths). Tolerances: about 4 standard errors.
  const sdW = Math.sqrt(Math.exp(2 * th.m * years + sigma ** 2 * years) * (Math.exp(sigma ** 2 * years) - 1));
  close(s.mean, th.mean, 4 * sdW / Math.sqrt(paths), 'mean');
  close(Math.log(s.median), Math.log(th.median), 4 * 1.2533 * sigma * Math.sqrt(years) / Math.sqrt(paths), 'median');
  close(s.probLoss, th.probLoss, 4 * Math.sqrt(th.probLoss * (1 - th.probLoss) / paths), 'P(loss)');
});

test('the same seed gives the same paths', () => {
  const a = simulatePaths({ mu: 0.05, sigma: 0.2, years: 5, paths: 3, seed: [1, 2, 3, 4, 5, 6] });
  const b = simulatePaths({ mu: 0.05, sigma: 0.2, years: 5, paths: 3, seed: [1, 2, 3, 4, 5, 6] });
  assert.deepEqual(a, b);
});
