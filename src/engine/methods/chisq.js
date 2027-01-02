import { assertFinitePositive, assertProbabilityOpen01, assertPowerAboveAlpha, PowerLabError } from '../errors.js';
import { logGamma } from '../math/special.js';

// Pearson chi-square tests, asymptotic: noncentral chi-square with noncentrality N x w^2.
// Independence: df = (rows - 1)(columns - 1). Goodness of fit: df = categories - 1, with
// expected proportions fixed in advance. Foundational: Pearson (1900). Calculation: Cohen (1988).

const LIMIT = 100; // rows, columns or categories
const MAX_N = 1e8;

// Regularized upper incomplete gamma Q(a, x): series below a + 1, continued fraction above.
function gammaQ(a, x) {
  if (x <= 0) return 1;
  const front = Math.exp(-x + a * Math.log(x) - logGamma(a));
  if (x < a + 1) {
    let term = 1 / a, sum = term;
    for (let i = 1; i < 100000 && Math.abs(term) > Math.abs(sum) * 1e-16; i++) { term *= x / (a + i); sum += term; }
    return 1 - sum * front;
  }
  const tiny = 1e-300;
  let b = x + 1 - a, c = 1 / tiny, d = 1 / b, h = d;
  for (let i = 1; i < 100000; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b; if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c; if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    h *= d * c;
    if (Math.abs(d * c - 1) < 1e-16) break;
  }
  return front * h;
}

export function chiSquareCritical(alpha, df) {
  let lo = 0, hi = df + 10;
  while (gammaQ(df / 2, hi / 2) > alpha) hi *= 2;
  for (let i = 0; i < 200 && hi - lo > 1e-12 * hi; i++) {
    const mid = (lo + hi) / 2;
    if (gammaQ(df / 2, mid / 2) > alpha) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

// Upper tail of the noncentral chi-square: Poisson mixture of central tails, summed out from the mode.
export function noncentralChiSquareSurvival(x, df, lambda) {
  const mu = lambda / 2;
  if (mu === 0) return gammaQ(df / 2, x / 2);
  const mode = Math.floor(mu);
  const weight = j => Math.exp(-mu + j * Math.log(mu) - logGamma(j + 1));
  let sum = 0;
  for (let j = mode; j < mode + 100000; j++) { const w = weight(j); sum += w * gammaQ(df / 2 + j, x / 2); if (w < 1e-16) break; }
  for (let j = mode - 1; j >= 0; j--) { const w = weight(j); sum += w * gammaQ(df / 2 + j, x / 2); if (w < 1e-16) break; }
  return Math.min(1, sum);
}

function count(value, name) {
  if (!Number.isInteger(value) || value < 2 || value > LIMIT) {
    throw new PowerLabError('DOMAIN_ERROR', `${name} must be a whole number from 2 to ${LIMIT}.`, { name, value });
  }
}
export const independenceDf = ({ rows, cols }) => { count(rows, 'Rows'); count(cols, 'Columns'); return (rows - 1) * (cols - 1); };
export const goodnessDf = ({ categories }) => { count(categories, 'The number of categories'); return categories - 1; };

function power(df, { n, w, alpha = 0.05 }) {
  if (!Number.isInteger(n) || n < 2) throw new PowerLabError('DOMAIN_ERROR', 'n must be a whole number of at least 2.', { n });
  assertFinitePositive(w, 'w'); assertProbabilityOpen01(alpha, 'alpha');
  return noncentralChiSquareSurvival(chiSquareCritical(alpha, df), df, n * w * w);
}

function sampleSize(methodId, df, { w, power: target, alpha = 0.05 }) {
  assertFinitePositive(w, 'w'); assertPowerAboveAlpha(target, alpha);
  const critical = chiSquareCritical(alpha, df);
  const at = n => noncentralChiSquareSurvival(critical, df, n * w * w);
  let lo = 1, hi = 2;
  while (at(hi) < target) {
    lo = hi; hi *= 2;
    if (hi > MAX_N) throw new PowerLabError('NON_CONVERGENCE', 'The sample needed is too large to calculate. Check the effect size.', { w });
  }
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (at(mid) >= target) hi = mid; else lo = mid; }
  return { methodId, n: hi, totalAnalyzable: hi, df, achievedPower: at(hi) };
}

export const chiIndPower = p => power(independenceDf(p), p);
export const chiIndSampleSize = p => sampleSize('PL-CHI-IND-01', independenceDf(p), p);
export const chiGofPower = p => power(goodnessDf(p), p);
export const chiGofSampleSize = p => sampleSize('PL-CHI-GOF-01', goodnessDf(p), p);

// Cohen's w between the expected (null) and alternative proportions.
export function wFromProportions(nullText, altText) {
  const p0 = parseProportions(nullText), p1 = parseProportions(altText);
  if (p0.length !== p1.length) throw new PowerLabError('DOMAIN_ERROR', 'Enter the same number of expected and alternative proportions.', {});
  const w = Math.sqrt(p0.reduce((sum, v, i) => sum + (p1[i] - v) ** 2 / v, 0));
  if (!(w > 1e-9)) throw new PowerLabError('DOMAIN_ERROR', 'The alternative proportions must differ from the expected proportions.', {});
  return w;
}

// Expected proportions under the null, typed as a list. They do not change the sample size when w is entered.
export function parseProportions(text) {
  const parts = String(text).split(',').map(s => s.trim()).filter(Boolean);
  const p = parts.map(Number);
  const fail = message => { throw new PowerLabError('DOMAIN_ERROR', message, { text }); };
  if (p.length < 2) fail('Enter at least two expected proportions, separated by commas.');
  if (p.some(v => !(v > 0 && v < 1))) fail('Each expected proportion must be a decimal between 0 and 1, for example 0.30.');
  if (Math.abs(p.reduce((a, b) => a + b, 0) - 1) > 0.001 + 1e-9) fail('Expected proportions must sum to 1.');
  return p;
}
