import { assertPowerAboveAlpha, assertProbabilityOpen01, PowerLabError } from '../errors.js';
import { logGamma, regularizedIncompleteBeta, normalQuantile } from '../math/special.js';

// Conditional exact McNemar test. Two-sided p-value is twice the smaller tail.
// Foundational test reference: McNemar (1947).
// No published source has been identified for this exact conditional power and
// sample-size calculation. Derivation: docs/statistical_methods_register.md.

function validateAlternative(alternative) {
  if (!['two-sided', 'greater', 'less'].includes(alternative)) {
    throw new PowerLabError('DOMAIN_ERROR', 'alternative must be two-sided, greater or less.', { alternative });
  }
}

function validateDiscordance(p12, p21) {
  if (![p12, p21].every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1)) {
    throw new PowerLabError('DOMAIN_ERROR', 'p12 and p21 must each be finite probabilities in [0, 1].', { p12, p21 });
  }
  if (p12 + p21 > 1) {
    throw new PowerLabError('DOMAIN_ERROR', 'p12 + p21 must not exceed 1.', { p12, p21 });
  }
}

function binomialCdf(k, n, p) {
  if (k < 0) return 0;
  if (k >= n) return 1;
  if (p === 0) return 1;
  if (p === 1) return 0;
  return regularizedIncompleteBeta(1 - p, n - k, k + 1);
}

function binomialSurvival(kMinusOne, n, p) {
  if (kMinusOne < 0) return 1;
  if (kMinusOne >= n) return 0;
  if (p === 0) return 0;
  if (p === 1) return 1;
  return regularizedIncompleteBeta(p, kMinusOne + 1, n - kMinusOne);
}

function conditionalCritical(D, alpha, alternative) {
  if (D === 0) return { lower: -1, upper: D + 1 };
  if (alternative === 'two-sided') {
    let lo = -1;
    let hi = Math.floor(D / 2);
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      const pValue = 2 * binomialCdf(mid, D, 0.5);
      if (pValue <= alpha) lo = mid;
      else hi = mid;
    }
    return { lower: lo, upper: D - lo };
  }
  if (alternative === 'less') {
    let lo = -1;
    let hi = D;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (binomialCdf(mid, D, 0.5) <= alpha) lo = mid;
      else hi = mid;
    }
    return { lower: lo, upper: D + 1 };
  }
  let lo = 0;
  let hi = D + 1;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (binomialSurvival(mid - 1, D, 0.5) <= alpha) hi = mid;
    else lo = mid;
  }
  return { lower: -1, upper: hi };
}

function conditionalPower(D, q, alpha, alternative) {
  if (D === 0) return 0;
  const critical = conditionalCritical(D, alpha, alternative);
  if (alternative === 'two-sided') {
    if (critical.lower < 0) return 0;
    return Math.min(1, binomialCdf(critical.lower, D, q) + binomialSurvival(critical.upper - 1, D, q));
  }
  if (alternative === 'less') {
    return critical.lower < 0 ? 0 : binomialCdf(critical.lower, D, q);
  }
  return critical.upper > D ? 0 : binomialSurvival(critical.upper - 1, D, q);
}

function binomialPmfArray(n, p) {
  const out = new Float64Array(n + 1);
  if (p === 0) {
    out[0] = 1;
    return out;
  }
  if (p === 1) {
    out[n] = 1;
    return out;
  }
  const mode = Math.min(n, Math.max(0, Math.floor((n + 1) * p)));
  const logPmf = logGamma(n + 1) - logGamma(mode + 1) - logGamma(n - mode + 1)
    + mode * Math.log(p) + (n - mode) * Math.log1p(-p);
  out[mode] = Math.exp(logPmf);
  for (let x = mode; x > 0; x -= 1) {
    out[x - 1] = out[x] * (x / (n - x + 1)) * ((1 - p) / p);
  }
  for (let x = mode; x < n; x += 1) {
    out[x + 1] = out[x] * ((n - x) / (x + 1)) * (p / (1 - p));
  }
  return out;
}

export function mcnemarPower({ nPairs, p12, p21, alpha = 0.05, alternative = 'two-sided' }) {
  if (!Number.isInteger(nPairs) || nPairs < 2) {
    throw new PowerLabError('DOMAIN_ERROR', 'nPairs must be an integer >= 2.', { nPairs });
  }
  validateAlternative(alternative);
  validateDiscordance(p12, p21);
  assertProbabilityOpen01(alpha, 'alpha');
  const pDisc = p12 + p21;
  if (pDisc === 0) return 0;
  const q = p12 / pDisc;
  const discordantCounts = binomialPmfArray(nPairs, pDisc);
  let power = 0;
  for (let D = 1; D <= nPairs; D += 1) {
    if (discordantCounts[D] < 1e-17) continue;
    power += discordantCounts[D] * conditionalPower(D, q, alpha, alternative);
  }
  return Math.min(1, Math.max(0, power));
}

export function mcnemarSampleSize({ p12, p21, power, alpha = 0.05, alternative = 'two-sided', maxPairs = 50000 }) {
  validateAlternative(alternative);
  validateDiscordance(p12, p21);
  assertPowerAboveAlpha(power, alpha);
  if (p12 + p21 === 0) {
    throw new PowerLabError('DOMAIN_ERROR', 'At least one discordant-pair probability must be positive.', { p12, p21 });
  }
  if (p12 === p21) {
    throw new PowerLabError('DOMAIN_ERROR', 'p12 and p21 must differ to plan a superiority McNemar test.', { p12, p21, alternative });
  }
  if (alternative === 'greater' && p12 <= p21) {
    throw new PowerLabError('DOMAIN_ERROR', 'For alternative greater, p12 must exceed p21.', { p12, p21 });
  }
  if (alternative === 'less' && p12 >= p21) {
    throw new PowerLabError('DOMAIN_ERROR', 'For alternative less, p12 must be below p21.', { p12, p21 });
  }
  if (!Number.isInteger(maxPairs) || maxPairs < 2) {
    throw new PowerLabError('DOMAIN_ERROR', 'maxPairs must be an integer >= 2.', { maxPairs });
  }

  const pDisc = p12 + p21;
  const q = p12 / pDisc;
  const tooLarge = () => new PowerLabError('NON_CONVERGENCE', `This design needs more than ${maxPairs.toLocaleString('en-US')} pairs. Check that the difference between p12 and p21 is large enough to matter.`, { maxPairs });
  const cache = new Map();
  const conditional = (D) => {
    if (!cache.has(D)) cache.set(D, conditionalPower(D, q, alpha, alternative));
    return cache.get(D);
  };
  const powerAt = (n) => {
    const counts = binomialPmfArray(n, pDisc);
    let total = 0;
    for (let D = 1; D <= n; D += 1) if (counts[D] >= 1e-17) total += counts[D] * conditional(D);
    return Math.min(1, Math.max(0, total));
  };

  // Large designs start the search near a normal approximation instead of at 2 pairs.
  const za = -normalQuantile(alternative === 'two-sided' ? alpha / 2 : alpha);
  const zb = normalQuantile(power);
  const diff = p12 - p21;
  const approx = ((za * Math.sqrt(pDisc) + zb * Math.sqrt(pDisc - diff * diff)) / diff) ** 2;
  if (approx > maxPairs) throw tooLarge();
  let start = approx > 1000 ? Math.floor(approx * 0.95) : 2;
  while (start > 2 && powerAt(start) >= power) start = Math.max(2, Math.floor(start * 0.95));

  for (let nPairs = start; nPairs <= maxPairs; nPairs += 1) {
    const achievedPower = powerAt(nPairs);
    if (achievedPower >= power) {
      return {
        methodId: 'PL-PROP-PAIRED-01',
        nPairs,
        totalAnalyzable: nPairs,
        achievedPower,
        previousPower: nPairs > 2 ? powerAt(nPairs - 1) : 0,
        minimumAtBoundary: nPairs === 2,
        test: 'Conditional exact McNemar test (two-sided p-value uses square/two-tail convention)',
      };
    }
  }
  throw tooLarge();
}
