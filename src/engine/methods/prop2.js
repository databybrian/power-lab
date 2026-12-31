import { assertAlternative, assertFinitePositive, assertProbabilityClosed01, assertProbabilityOpen01, assertPowerAboveAlpha, PowerLabError } from '../errors.js';
import { normalCdf, normalQuantile } from '../math/special.js';
import { ceilSafe } from '../round.js';

// Two-proportion z-test: pooled variance under the null, separate variances under the
// alternative, no continuity correction.
// Calculation reference: Fleiss, Levin & Paik (2003), subject to formula confirmation.
// 'one-sided' means a test in the direction of the two proportions entered.
export function prop2Power({ n1, n2, p1, p2, alpha = 0.05, alternative = 'two-sided' }) {
  if (!Number.isInteger(n1) || n1 < 1 || !Number.isInteger(n2) || n2 < 1) {
    throw new PowerLabError('DOMAIN_ERROR', 'Group sizes must be whole numbers of at least 1.', { n1, n2 });
  }
  assertProbabilityClosed01(p1, 'p1');
  assertProbabilityClosed01(p2, 'p2');
  assertProbabilityOpen01(alpha, 'alpha');
  assertAlternative(alternative);
  const pooled = (n1 * p1 + n2 * p2) / (n1 + n2);
  const se0 = Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2));
  const se1 = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  if (se1 === 0) throw new PowerLabError('DOMAIN_ERROR', 'Proportions of exactly 0 and 1 leave no variation to plan for.', { p1, p2 });
  const delta = Math.abs(p1 - p2);
  const z = -normalQuantile(alternative === 'one-sided' ? alpha : alpha / 2);
  const upper = normalCdf((delta - z * se0) / se1);
  return alternative === 'one-sided' ? upper : upper + normalCdf((-delta - z * se0) / se1);
}

export function prop2SampleSize({ p1, p2, power, alpha = 0.05, k = 1, alternative = 'two-sided' }) {
  assertProbabilityClosed01(p1, 'p1');
  assertProbabilityClosed01(p2, 'p2');
  assertPowerAboveAlpha(power, alpha);
  assertFinitePositive(k, 'k');
  assertAlternative(alternative);
  if (p1 === p2) throw new PowerLabError('DOMAIN_ERROR', 'p1 and p2 must differ.', { p1, p2 });

  const za = -normalQuantile(alternative === 'one-sided' ? alpha : alpha / 2);
  const zb = normalQuantile(power);
  const pbar = (p1 + k * p2) / (1 + k);
  const root = za * Math.sqrt((1 + 1 / k) * pbar * (1 - pbar)) + zb * Math.sqrt(p1 * (1 - p1) + (p2 * (1 - p2)) / k);
  const n1Exact = (root * root) / ((p1 - p2) ** 2);

  const minN1 = Math.max(2, ceilSafe(2 / k));
  const at = (n1) => prop2Power({ n1, n2: ceilSafe(k * n1), p1, p2, alpha, alternative });
  let n1 = Math.max(minN1, ceilSafe(n1Exact));
  while (at(n1) < power) {
    n1 += 1;
    if (n1 > 1e8) throw new PowerLabError('NON_CONVERGENCE', 'The required sample size is too large to calculate.', { n1 });
  }
  while (n1 > minN1 && at(n1 - 1) >= power) n1 -= 1;
  const n2 = ceilSafe(k * n1);
  return {
    methodId: 'PL-PROP-2-01',
    n1Exact,
    n1,
    n2,
    totalAnalyzable: n1 + n2,
    achievedPower: at(n1),
    smallestExpectedCount: Math.min(n1 * p1, n1 * (1 - p1), n2 * p2, n2 * (1 - p2)),
    minimumAtBoundary: n1 === minN1,
  };
}
