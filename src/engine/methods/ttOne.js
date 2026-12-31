import { assertPowerAboveAlpha, assertProbabilityOpen01, PowerLabError } from '../errors.js';
import { noncentralTCdf, solveMonotoneRoot, tQuantile } from '../math/special.js';

// One-sample t-test: noncentral t, df = n - 1.
// Foundational: Student (1908). Calculation: Cohen (1988).

function validateAlternative(alternative) {
  if (!['two-sided', 'greater', 'less'].includes(alternative)) {
    throw new PowerLabError('DOMAIN_ERROR', 'alternative must be two-sided, greater or less.', { alternative });
  }
}

function validateEffect(d, alternative) {
  if (typeof d !== 'number' || !Number.isFinite(d) || d === 0) {
    throw new PowerLabError('DOMAIN_ERROR', 'd must be a finite, non-zero signed standardized difference.', { d });
  }
  if (alternative === 'greater' && d <= 0) {
    throw new PowerLabError('DOMAIN_ERROR', 'For alternative greater, d must be positive (mean above the reference value).', { d, alternative });
  }
  if (alternative === 'less' && d >= 0) {
    throw new PowerLabError('DOMAIN_ERROR', 'For alternative less, d must be negative (mean below the reference value).', { d, alternative });
  }
}

export function ttOnePower({ n, d, alpha = 0.05, alternative = 'two-sided' }) {
  if (!Number.isInteger(n) || n < 2) {
    throw new PowerLabError('DOMAIN_ERROR', 'n must be an integer >= 2.', { n });
  }
  validateAlternative(alternative);
  validateEffect(d, alternative);
  assertProbabilityOpen01(alpha, 'alpha');
  const df = n - 1;
  const ncp = d * Math.sqrt(n);
  if (alternative === 'greater') {
    return noncentralTCdf(tQuantile(alpha, df), df, -ncp);
  }
  if (alternative === 'less') {
    return noncentralTCdf(tQuantile(alpha, df), df, ncp);
  }
  const critical = -tQuantile(alpha / 2, df);
  return noncentralTCdf(-critical, df, ncp) + noncentralTCdf(-critical, df, -ncp);
}

export function ttOneSampleSize({ d, power, alpha = 0.05, alternative = 'two-sided' }) {
  validateAlternative(alternative);
  validateEffect(d, alternative);
  assertPowerAboveAlpha(power, alpha);
  const continuousPower = (n) => {
    const df = n - 1;
    const ncp = d * Math.sqrt(n);
    if (alternative === 'greater') {
      return noncentralTCdf(tQuantile(alpha, df), df, -ncp);
    }
    if (alternative === 'less') {
      return noncentralTCdf(tQuantile(alpha, df), df, ncp);
    }
    const critical = -tQuantile(alpha / 2, df);
    return noncentralTCdf(-critical, df, ncp) + noncentralTCdf(-critical, df, -ncp);
  };

  const minN = 2;
  const minPower = ttOnePower({ n: minN, d, alpha, alternative });
  if (minPower >= power) return { methodId: 'PL-TT-ONE-01', nExact: minN, n: minN, totalAnalyzable: minN, achievedPower: minPower, minimumAtBoundary: true };
  let hi = 4;
  while (continuousPower(hi) < power) {
    hi *= 2;
    if (hi > 1e8) {
      throw new PowerLabError('NON_CONVERGENCE', 'PL-TT-ONE-01 could not bracket the requested power.', { hi, power, d, alternative });
    }
  }
  const nExact = solveMonotoneRoot((n) => continuousPower(n) - power, 2, hi, { label: 'PL-TT-ONE-01' });
  let n = Math.ceil(nExact);
  while (ttOnePower({ n, d, alpha, alternative }) < power) {
    n += 1;
    if (n > 1e8) throw new PowerLabError('NON_CONVERGENCE', 'PL-TT-ONE-01 integer verification exceeded limit.', { n });
  }
  return {
    methodId: 'PL-TT-ONE-01',
    nExact,
    n,
    totalAnalyzable: n,
    achievedPower: ttOnePower({ n, d, alpha, alternative }),
    minimumAtBoundary: false,
  };
}
