// The standard normal distribution function, Phi(x) = P(Z <= x).
//
// G. Marsaglia, "Evaluating the normal distribution", Journal of Statistical Software
// 11(4), 2004: the Taylor series of Phi(x) - 1/2 = phi(x) (x + x^3/3 + x^5/(3·5) + ...),
// summed until the terms no longer change the sum. The absolute error stays near 1e-15;
// far in the tails, where Phi is tiny, the relative error grows.

const LOG_SQRT_2PI = 0.91893853320467274178;

export function normalCdf(x) {
  if (x < -37) return 0;
  if (x > 37) return 1;
  let s = x, t = 0, b = x;
  const q = x * x;
  for (let i = 1; s !== t; ) {
    t = s;
    i += 2;
    b *= q / i;
    s = t + b;
  }
  return 0.5 + s * Math.exp(-0.5 * q - LOG_SQRT_2PI);
}
