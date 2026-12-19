// A half-and-half portfolio of two assets, over one period.
// Simple returns combine with the weights; log returns do not.
const weights = [0.5, 0.5];
const R = [0.40, -0.20];                   // simple returns of the two assets
const r = R.map(x => Math.log(1 + x));     // their log returns

// The true return of the portfolio: $1000 becomes 500 × 1.40 + 500 × 0.80.
const Rp = weights[0] * R[0] + weights[1] * R[1];
console.log("Simple return of the portfolio:", Rp);
console.log("Check, $1000 becomes:          ", 500 * 1.40 + 500 * 0.80);

// The weighted mean of the log returns is NOT the log return of the portfolio.
const wrong = weights[0] * r[0] + weights[1] * r[1];
console.log("Weighted mean of the log returns:", wrong, "→", Math.exp(wrong) - 1);
console.log("True log return of the portfolio:", Math.log(1 + Rp));
