// node --test : the lesson's formulas, and every number that the page cites.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  simple, compound, path, interestOfYear, doublingTime, ruleOf72, ruleOf72ExactRate,
  effectiveRate, effectiveRateNaive, nominalRate, forceOfInterest, periodicRate,
  mortgageMonthlyRate, presentValue, annuityFactor, accumulationFactor, payment,
  amortization, balanceAfter, realRate, accumulate, equivalentForce,
} from './interest.mjs';

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} ${a} vs ${b}`);
const cents = (a, b, msg) => close(a, b, 0.005, msg);

test('section 1: $10,000 at 6 % for 30 years, yearly, monthly and simple', () => {
  cents(compound(10000, 0.06, 30), 57434.91);
  cents(10000 * (1 + effectiveRate(0.06, 12)) ** 30, 60225.75);
  cents(10000 * 1.005 ** 360, 60225.75);
  assert.equal(simple(10000, 0.06, 30), 28000);
  assert.equal(simple(10000, 0.06, 30) - 10000, 18000);
  cents(10000 * 1.005 ** 360 - compound(10000, 0.06, 30), 2790.84);
});

test('section 2: the interest of the first three years, and the interest on interest', () => {
  cents(interestOfYear(10000, 0.06, 1), 600);
  cents(interestOfYear(10000, 0.06, 2), 636);
  cents(interestOfYear(10000, 0.06, 3), 674.16);
  cents(compound(10000, 0.06, 30) - simple(10000, 0.06, 30), 29434.91);
  cents(compound(10000, 0.06, 30) - 10000, 47434.91);
  const p = path(10000, 0.06, 30);
  assert.equal(p.length, 31);
  assert.equal(p[0], 10000);
  cents(p[30], 57434.91);
  // Each year's interest is the previous one times 1 + i.
  for (let t = 2; t <= 30; t++) close(interestOfYear(1, 0.06, t) / interestOfYear(1, 0.06, t - 1), 1.06, 1e-12);
});

test('section 3: doubling times, the rule of 72, and where it is exact', () => {
  const table = [[0.02, 35.00, 36], [0.04, 17.67, 18], [0.06, 11.90, 12], [0.08, 9.01, 9],
    [0.10, 7.27, 7.2], [0.12, 6.12, 6], [0.18, 4.19, 4], [0.24, 3.22, 3]];
  for (const [i, exact, rule] of table) {
    close(doublingTime(i), exact, 0.005, `doubling at ${i}`);
    close(ruleOf72(i), rule, 1e-12, `rule at ${i}`);
  }
  close(compound(1, 0.08, doublingTime(0.08)), 2, 1e-12);
  close(ruleOf72ExactRate(), 0.0785, 0.00005);
  close(doublingTime(ruleOf72ExactRate()), ruleOf72(ruleOf72ExactRate()), 1e-9);
  close(1.07 ** 10, 1.967, 0.0005);
  close(1.07 ** 40, 14.97, 0.005);
  assert.ok(doublingTime(0.2) < 4);
  close(doublingTime(0.03), 23.4, 0.05);
  // Good from 4 to 12 %: within 2.1 % of the exact time.
  for (let i = 0.04; i <= 0.12 + 1e-9; i += 0.005) assert.ok(Math.abs(ruleOf72(i) / doublingTime(i) - 1) < 0.021, `rule at ${i}`);
  // ln 2 / ln(1 + i) = ln 2 / i + ln 2 / 2 + O(i): the rule is 69.3 / (100 i) plus about 0.35.
  for (const i of [0.001, 0.0001]) close(doublingTime(i) - Math.LN2 / i, Math.LN2 / 2, i);
});

test('section 4: the effective rate of 6 % compounded m times a year', () => {
  const table = [[1, 6.0000, 57434.91], [2, 6.0900, 58916.03], [4, 6.1364, 59693.23],
    [12, 6.1678, 60225.75], [52, 6.1800, 60433.73], [365, 6.1831, 60487.53], [Infinity, 6.1837, 60496.47]];
  for (const [m, eff, value] of table) {
    close(100 * effectiveRate(0.06, m), eff, 0.00005, `m = ${m}`);
    cents(10000 * (1 + effectiveRate(0.06, m)) ** 30, value, `m = ${m}`);
  }
  for (let m = 1; m < 400; m++) assert.ok(effectiveRate(0.06, m + 1) > effectiveRate(0.06, m));
  close(100 * effectiveRate(0.18, 12), 19.56, 0.005);
  close(100 * effectiveRate(0.1999, 12), 21.93, 0.005);
  close(100 * effectiveRate(0.1999, 365), 22.12, 0.005);
  // A rate for one period, from the effective annual rate, and back.
  close(periodicRate(0.12, 12), 1.12 ** (1 / 12) - 1, 1e-15);
  close((1 + periodicRate(0.0618, 365)) ** 365 - 1, 0.0618, 1e-12);
});

test('section 5: (1 + 1/m)^m tends to e, and the naive formula loses the interest', () => {
  const lim = [[1, 2], [2, 2.25], [4, 2.441406], [12, 2.613035], [365, 2.714567], [1e6, 2.718280]];
  for (const [m, v] of lim) close(1 + effectiveRate(1, m), v, 5e-7, `m = ${m}`);
  close(1 + effectiveRate(1, Infinity), Math.E, 1e-15);
  // With m = 10^12 the naive formula is wrong in the third digit; with 10^15, 1 + j/m == 1.
  close(100 * effectiveRateNaive(0.06, 1e12), 6.1786, 0.00005);
  close(1.005 ** 12, 1.061678, 5e-7);
  assert.ok(Math.abs(effectiveRateNaive(0.06, 1e12) - effectiveRate(0.06, Infinity)) > 4e-5);
  assert.equal(effectiveRateNaive(0.06, 1e15), 0);
  close(effectiveRate(0.06, 1e15), Math.expm1(0.06), 1e-15);
  close(100 * forceOfInterest(0.06), 5.8269, 0.00005);
  close(100 * Math.expm1(0.06), 6.1837, 0.00005);
  close(Math.LN2 / 0.06, 11.55, 0.005);
});

test('section 6: present values, a lump sum against payments, saving early', () => {
  cents(presentValue(20000, 0.04, 10), 13511.28);
  cents(compound(presentValue(20000, 0.04, 10), 0.04, 10), 20000);
  close(50000 * annuityFactor(0.04, 25), 781104.00, 0.005);
  // a(n, i) is the sum of the discounted payments.
  let s = 0;
  for (let k = 1; k <= 25; k++) s += presentValue(1, 0.04, k);
  close(annuityFactor(0.04, 25), s, 1e-12);
  cents(200 * accumulationFactor(0.005, 480), 398298.15);
  cents(200 * accumulationFactor(0.005, 360), 200903.01);
  assert.equal(annuityFactor(0, 12), 12);
  assert.equal(accumulationFactor(0, 12), 12);
  close(accumulationFactor(0.005, 480), annuityFactor(0.005, 480) * 1.005 ** 480, 1e-9);
});

test('section 7: a $400,000 mortgage at 5 % compounded twice a year, over 25 years', () => {
  const i = mortgageMonthlyRate(0.05);
  close(100 * i, 0.41239, 0.000005);
  close(100 * 0.05 / 12, 0.41667, 0.000005);
  close(100 * effectiveRate(0.05, 2), 5.0625, 0.00005);
  close((1 + i) ** 12, 1.025 ** 2, 1e-14);
  const c = payment(400000, i, 300);
  cents(c, 2326.42);
  cents(300 * c - 400000, 297925.98);
  cents(300 * c, 697925.98);
  const c12 = payment(400000, 0.05 / 12, 300);
  cents(c12, 2338.36);
  cents(c12 - c, 11.94);
  cents(300 * c12 - 400000, 301508.05);
  cents(payment(400000, i, 360), 2134.76);
  cents(360 * payment(400000, i, 360) - 400000, 368514.58);
  const A = amortization(400000, i, 300);
  cents(A[0].interest, 1649.57);
  cents(A[0].principal, 676.85);
  assert.equal(A.at(-1).balance, 0);
  assert.equal(A.findIndex(r => r.principal >= r.interest) + 1, 133);
  assert.equal(A.findIndex(r => r.balance <= 200000) + 1, 194);
  cents(A.slice(0, 60).reduce((t, r) => t + r.interest, 0), 93615.23);
  cents(A[59].balance, 354030.03);
  close(balanceAfter(400000, i, 300, 60), A[59].balance, 1e-6);
  close(A.reduce((t, r) => t + r.principal, 0), 400000, 1e-6);
});

test('section 8: real rates', () => {
  close(100 * realRate(0.04, 0.03), 0.97, 0.005);
  close(100 * realRate(0.02, 0.03), -0.97, 0.005);
  close((1 + realRate(0.04, 0.03)) * 1.03, 1.04, 1e-15);
});

test('section 9: the nominal rates j(m) decrease from i to the force of interest', () => {
  for (const i of [0.01, 0.05, 0.06, 0.2]) {
    let prev = Infinity;
    for (const m of [1, 2, 3, 4, 6, 12, 52, 365, 1e4, Infinity]) {
      const j = nominalRate(i, m);
      assert.ok(j < prev, `i = ${i}, m = ${m}`);
      close(effectiveRate(j, m), i, 1e-14);
      prev = j;
    }
    close(nominalRate(i, 1), i, 1e-15);
    close(nominalRate(i, Infinity), Math.log1p(i), 1e-15);
  }
  close(100 * nominalRate(0.05, 12), 4.8889, 0.00005);
  close(100 * forceOfInterest(0.05), 4.8790, 0.00005);
  // ln(1 + effective rate) = m ln(1 + j/m) ≈ j - j^2/(2m): the gap with e^j - 1.
  const gap = effectiveRate(0.06, Infinity) - effectiveRate(0.06, 365);
  close(gap, Math.exp(0.06) * 0.06 ** 2 / 730, 1e-9);
  close(gap, 5.2e-6, 0.05e-6);
});

test('section 9: a force of interest that varies, against the closed form', () => {
  const delta = t => 0.03 + 0.01 * t;
  close(accumulate(delta, 5), Math.exp(0.275), 1e-14);
  close(equivalentForce(delta, 5), 0.055, 1e-14);
  close(100 * Math.expm1(0.055), 5.6541, 0.00005);
  // Simpson's rule on a smooth δ: the error falls like h^4.
  const d2 = t => 0.04 + 0.02 * Math.sin(t);
  const exact = Math.exp(0.04 * 10 + 0.02 * (1 - Math.cos(10)));
  close(accumulate(d2, 10, 1000), exact, 1e-10);
  assert.ok(Math.abs(accumulate(d2, 10, 100) - exact) > 1000 * Math.abs(accumulate(d2, 10, 1000) - exact) * 0.5);
});

test('the exercises', () => {
  cents(compound(5000, 0.04, 10), 7401.22);
  cents(compound(5000, 0.04, 10) - simple(5000, 0.04, 10), 401.22);
  assert.equal(simple(5000, 0.04, 10), 7000);
  close(100 * effectiveRate(0.24, 12), 26.82, 0.005);
  close(Math.LN2 / Math.log1p(0.02), 35.0, 0.05);
  const i6 = mortgageMonthlyRate(0.06);
  close(100 * i6, 0.49386, 0.000005);
  cents(payment(300000, i6, 300), 1919.42);
  cents(payment(300000, 0.005, 300), 1932.90);
  cents(payment(300000, 0.005, 300) - payment(300000, i6, 300), 13.48);
  close(payment(300000, i6, 300), 300000 * i6 / (1 - 1.03 ** -50), 1e-9);
  // Exercise 4: ln 2 / i + ln 2 / 2 against the exact doubling time.
  close(Math.LN2 / 0.02 + Math.LN2 / 2, 35.00, 0.005);
  close(Math.LN2 / 0.18 + Math.LN2 / 2, 4.20, 0.005);
  // Exercise 5: δ(t) = 5 % - 1 % × t over 5 years.
  const d5 = t => 0.05 - 0.01 * t;
  cents(1000 / accumulate(d5, 5), 882.50);
  close(equivalentForce(d5, 5), 0.025, 1e-14);
  close(100 * Math.expm1(0.025), 2.53, 0.005);
});
