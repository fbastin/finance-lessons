// Compound interest: growth, rates and their conversions, present values, loans.
// Lesson 03, "Compound interest". Every function works in Node and in the browser.
// Rates are decimals: 0.06 means 6 %. Times are in years unless a function says otherwise.
//
// Powers are computed as exp(t · log1p(i)) and rates as expm1(…): with a tiny rate, 1 + i
// would round the rate away (section 5 of the lesson shows how badly).

// ---------- simple and compound interest ----------

// Simple interest: the interest is paid out, never reinvested. P (1 + i t).
export const simple = (P, i, t) => P * (1 + i * t);

// Compound interest: the interest is added to the capital and earns interest in turn.
// P (1 + i)^t, for any t ≥ 0, whole or not.
export const compound = (P, i, t) => P * Math.exp(t * Math.log1p(i));

// The value at the end of each year 0, 1, …, years.
export const path = (P, i, years, f = compound) => Array.from({ length: years + 1 }, (_, t) => f(P, i, t));

// The interest earned in year t (from t - 1 to t) with compound interest.
export const interestOfYear = (P, i, t) => compound(P, i, t) - compound(P, i, t - 1);

// ---------- doubling ----------

// The time for an amount to double at the effective rate i: ln 2 / ln(1 + i).
export const doublingTime = i => Math.LN2 / Math.log1p(i);

// The rule of 72: 72 divided by the rate in percent.
export const ruleOf72 = i => 0.72 / i;

// The rate at which the rule of 72 is exact: ln 2 / ln(1 + i) = 0.72 / i, by bisection
// on [1 %, 20 %], where the rule's error changes sign once.
export function ruleOf72ExactRate() {
  const g = i => doublingTime(i) - ruleOf72(i);
  let a = 0.01, b = 0.2;
  for (let k = 0; k < 80; k++) {
    const c = (a + b) / 2;
    if (Math.sign(g(c)) === Math.sign(g(a))) a = c; else b = c;
  }
  return (a + b) / 2;
}

// ---------- nominal and effective rates ----------

// The effective annual rate of a nominal annual rate j compounded m times a year:
// (1 + j/m)^m - 1. m = Infinity gives continuous compounding, e^j - 1.
export function effectiveRate(j, m) {
  if (m === Infinity) return Math.expm1(j);
  return Math.expm1(m * Math.log1p(j / m));
}

// The same computed the way a calculator would, (1 + j/m)^m - 1: wrong for a large m.
export const effectiveRateNaive = (j, m) => (1 + j / m) ** m - 1;

// The nominal annual rate, compounded m times a year, equivalent to the effective annual
// rate i: m ((1 + i)^(1/m) - 1). m = Infinity gives the force of interest ln(1 + i).
export function nominalRate(i, m) {
  if (m === Infinity) return Math.log1p(i);
  return m * Math.expm1(Math.log1p(i) / m);
}

// The force of interest δ, the continuously compounded rate equivalent to i: ln(1 + i).
export const forceOfInterest = i => Math.log1p(i);

// The rate for one period when there are k periods a year, equivalent to the effective
// annual rate i: (1 + i)^(1/k) - 1.
export const periodicRate = (i, k) => Math.expm1(Math.log1p(i) / k);

// The monthly rate of a Canadian fixed-rate mortgage: the nominal rate j is compounded
// twice a year (Interest Act, s. 6), the payments are monthly. (1 + j/2)^(2/12) - 1.
export const mortgageMonthlyRate = (j, timesPerYear = 2) =>
  Math.expm1((timesPerYear / 12) * Math.log1p(j / timesPerYear));

// ---------- present value ----------

// What W due in t years is worth today at the rate i: W / (1 + i)^t.
export const presentValue = (W, i, t) => W * Math.exp(-t * Math.log1p(i));

// a(n, i): the present value of n payments of 1, at the end of each of n periods.
// (1 - (1 + i)^-n) / i, and n when i = 0.
export function annuityFactor(i, n) {
  if (i === 0) return n;
  return -Math.expm1(-n * Math.log1p(i)) / i;
}

// s(n, i): the value, just after the last one, of n payments of 1, one per period.
// ((1 + i)^n - 1) / i, and n when i = 0.
export function accumulationFactor(i, n) {
  if (i === 0) return n;
  return Math.expm1(n * Math.log1p(i)) / i;
}

// ---------- loans ----------

// The payment that repays P in n periods at the periodic rate i: P / a(n, i).
export const payment = (P, i, n) => P / annuityFactor(i, n);

// The amortization table: for each payment k = 1, …, n, the interest, the principal
// repaid and the balance left. The payment is not rounded to the cent.
export function amortization(P, i, n) {
  const c = payment(P, i, n);
  const rows = [];
  let balance = P;
  for (let k = 1; k <= n; k++) {
    const interest = balance * i;
    const principal = c - interest;
    balance -= principal;
    rows.push({ k, payment: c, interest, principal, balance: Math.abs(balance) < 1e-6 * P ? 0 : balance });
  }
  return rows;
}

// The balance left after k payments, in closed form: P (1 + i)^k - c s(k, i).
export const balanceAfter = (P, i, n, k) =>
  compound(P, i, k) - payment(P, i, n) * accumulationFactor(i, k);

// ---------- inflation ----------

// The real rate: what the money buys grows by (1 + i) / (1 + π) - 1.
export const realRate = (i, inflation) => (1 + i) / (1 + inflation) - 1;

// ---------- a rate that varies (section 9) ----------

// The accumulation factor exp(∫_0^T δ(t) dt) for a force of interest δ(t), by Simpson's
// rule with n intervals (n even).
export function accumulate(delta, T, n = 1000) {
  if (n % 2) n += 1;
  const h = T / n;
  let s = delta(0) + delta(T);
  for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * delta(k * h);
  return Math.exp((s * h) / 3);
}

// The constant force of interest that gives the same growth over [0, T]: the mean of δ.
export const equivalentForce = (delta, T, n = 1000) => Math.log(accumulate(delta, T, n)) / T;
