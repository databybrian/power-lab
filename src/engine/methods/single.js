// Single-group planning: a mean or proportion to a margin of error, and a proportion against a target.
// Mean: t half-width solved for n (Penn State STAT 800, lesson 4.6.4). Proportion: normal approximation.
// Benchmark test: normal approximation, null variance p0, alternative variance p1 (NIST e-Handbook 7.2.4.2).
import { normalCdf, normalQuantile, tQuantile } from '../../math/special.js';

const MAX_N = 10_000_000;
const need = (ok, message) => { if (!ok) throw new Error(message); };
const open01 = v => v > 0 && v < 1;
const z = alpha => normalQuantile(1 - alpha / 2);
const search = (start, ok) => { let n = Math.max(2, start); while (!ok(n)) { n += 1; need(n <= MAX_N, 'The sample size needed is above 10,000,000.'); } return n; };

export const meanMargin = (sd, alpha, n) => tQuantile(1 - alpha / 2, n - 1) * sd / Math.sqrt(n);
export const propMargin = (p, alpha, n) => z(alpha) * Math.sqrt(p * (1 - p) / n);
export function benchmarkPower(p0, p1, alpha, n) {
  const a = z(alpha) * Math.sqrt(p0 * (1 - p0)), d = (p1 - p0) * Math.sqrt(n), q = Math.sqrt(p1 * (1 - p1));
  return normalCdf((d - a) / q) + normalCdf((-d - a) / q);
}
function check(id, x) {
  need(open01(x.alpha), 'Enter alpha as a decimal, for example 0.05.');
  if (id === 'mean') need(x.sd > 0 && x.margin > 0, 'Enter a standard deviation and margin above zero.');
  if (id === 'prop') need(open01(x.p) && open01(x.margin), 'Enter the proportion and margin as decimals, for example 0.5 and 0.05.');
  if (id === 'bench') {
    need(open01(x.p0) && open01(x.p1), 'Enter proportions as decimals between 0 and 1.');
    need(x.p0 !== x.p1, 'The two proportions must be different.');
    need(x.power > x.alpha && x.power < 1, 'Enter power as a decimal, for example 0.80.');
  }
}
export function singleSampleSize(id, x) {
  check(id, x);
  if (id === 'mean') {
    const n = search(Math.floor((z(x.alpha) * x.sd / x.margin) ** 2) - 2, k => meanMargin(x.sd, x.alpha, k) <= x.margin);
    return { n, achieved: meanMargin(x.sd, x.alpha, n) };
  }
  if (id === 'prop') {
    const n = Math.max(2, Math.ceil(z(x.alpha) ** 2 * x.p * (1 - x.p) / x.margin ** 2));
    return { n, achieved: propMargin(x.p, x.alpha, n) };
  }
  const n = search(2, k => benchmarkPower(x.p0, x.p1, x.alpha, k) >= x.power);
  return { n, achieved: benchmarkPower(x.p0, x.p1, x.alpha, n) };
}
// For a known n: margin of error, or power plus the smallest detectable proportion on the side entered.
export function singleFixed(id, x, n) {
  check(id, x);
  need(Number.isInteger(n) && n >= 2 && n <= MAX_N, 'Enter a whole number of 2 or more.');
  if (id === 'mean') return { margin: meanMargin(x.sd, x.alpha, n) };
  if (id === 'prop') return { margin: propMargin(x.p, x.alpha, n) };
  const up = x.p1 > x.p0;
  let near = x.p0, far = up ? 1 - 1e-9 : 1e-9, detectable = null;
  if (benchmarkPower(x.p0, far, x.alpha, n) >= x.power) {
    for (let i = 0; i < 50; i++) { const m = (near + far) / 2; if (benchmarkPower(x.p0, m, x.alpha, n) >= x.power) far = m; else near = m; }
    detectable = far;
  }
  return { power: benchmarkPower(x.p0, x.p1, x.alpha, n), detectable };
}

// Points around n: margin of error for the two estimates, power for the target test.
export function singleCurve(id, x, n) {
  const lo = Math.max(2, Math.floor(n * .4)), hi = Math.min(MAX_N, Math.max(lo + 12, Math.ceil(n * 1.6)));
  const step = Math.max(1, Math.ceil((hi - lo) / 24)), s = new Set([n]);
  for (let k = lo; k <= hi; k += step) s.add(k);
  return [...s].sort((a, b) => a - b).map(k => {
    const f = singleFixed(id, x, k);
    return { n: k, y: id === 'bench' ? f.power : f.margin };
  });
}
