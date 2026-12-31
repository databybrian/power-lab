import { ceilSafe } from '../round.js';
import { assertPowerAboveAlpha, assertProbabilityOpen01, PowerLabError } from '../errors.js';
import { noncentralTCdf, solveMonotoneRoot, tQuantile } from '../math/special.js';

// Welch t-test, two-sided: noncentral-t approximation with Welch-Satterthwaite df.
// Foundational: Welch (1947). Degrees of freedom: Satterthwaite (1946).

function positive(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new PowerLabError('DOMAIN_ERROR', name + ' must be finite and greater than zero.', { [name]: value });
  }
}

function welchTerms({ n1, n2, meanDiff, sd1, sd2 }) {
  const v1 = (sd1 * sd1) / n1;
  const v2 = (sd2 * sd2) / n2;
  const variance = v1 + v2;
  const df = (variance * variance) / ((v1 * v1) / (n1 - 1) + (v2 * v2) / (n2 - 1));
  const ncp = meanDiff / Math.sqrt(variance);
  return { df, ncp };
}

export function ttWelchPower({ n1, n2, meanDiff, sd1, sd2, alpha = 0.05 }) {
  if (!Number.isInteger(n1) || n1 < 2 || !Number.isInteger(n2) || n2 < 2) {
    throw new PowerLabError('DOMAIN_ERROR', 'n1 and n2 must be integers >= 2.', { n1, n2 });
  }
  positive(meanDiff, 'meanDiff');
  positive(sd1, 'sd1');
  positive(sd2, 'sd2');
  assertProbabilityOpen01(alpha, 'alpha');
  const { df, ncp } = welchTerms({ n1, n2, meanDiff, sd1, sd2 });
  const critical = -tQuantile(alpha / 2, df);
  const power = noncentralTCdf(-critical, df, ncp) + noncentralTCdf(-critical, df, -ncp);
  return Math.min(1, Math.max(0, power));
}

export function ttWelchSampleSize({ meanDiff, sd1, sd2, power, alpha = 0.05, k = 1 }) {
  positive(meanDiff, 'meanDiff');
  positive(sd1, 'sd1');
  positive(sd2, 'sd2');
  positive(k, 'k');
  assertPowerAboveAlpha(power, alpha);

  const continuousPower = (n1) => {
    const n2 = k * n1;
    const { df, ncp } = welchTerms({ n1, n2, meanDiff, sd1, sd2 });
    const critical = -tQuantile(alpha / 2, df);
    return noncentralTCdf(-critical, df, ncp) + noncentralTCdf(-critical, df, -ncp);
  };

  const minN1 = Math.max(3, Math.ceil(3 / k)), minN2 = ceilSafe(k * minN1);
  const minPower = ttWelchPower({ n1: minN1, n2: minN2, meanDiff, sd1, sd2, alpha });
  if (minPower >= power) return { methodId: 'PL-TT-WELCH-01', n1Exact: minN1, n2Exact: k * minN1, n1: minN1, n2: minN2, totalAnalyzable: minN1 + minN2, achievedPower: minPower, minimumAtBoundary: true, approximation: 'Welch-Satterthwaite degrees of freedom with noncentral-t approximation' };
  let hi = 6;
  while (continuousPower(hi) < power) {
    hi *= 2;
    if (hi > 1e8) {
      throw new PowerLabError('NON_CONVERGENCE', 'PL-TT-WELCH-01 could not bracket the requested power.', { hi, power, meanDiff, sd1, sd2, k });
    }
  }
  const n1Exact = solveMonotoneRoot((n1) => continuousPower(n1) - power, minN1, hi, { label: 'PL-TT-WELCH-01' });
  let n1 = Math.ceil(n1Exact);
  let n2 = ceilSafe(k * n1);
  while (ttWelchPower({ n1, n2, meanDiff, sd1, sd2, alpha }) < power) {
    n1 += 1;
    n2 = ceilSafe(k * n1);
    if (n1 > 1e8) throw new PowerLabError('NON_CONVERGENCE', 'PL-TT-WELCH-01 integer verification exceeded limit.', { n1, n2 });
  }
  const terms = welchTerms({ n1, n2, meanDiff, sd1, sd2 });
  return {
    methodId: 'PL-TT-WELCH-01',
    n1Exact,
    n2Exact: k * n1Exact,
    n1,
    n2,
    totalAnalyzable: n1 + n2,
    achievedPower: ttWelchPower({ n1, n2, meanDiff, sd1, sd2, alpha }),
    degreesFreedom: terms.df,
    noncentrality: terms.ncp,
    approximation: 'Welch-Satterthwaite degrees of freedom with noncentral-t approximation',
  };
}
