import {
  assertAlternative,
  assertFinitePositive,
  assertProbabilityOpen01,
  PowerLabError,
} from '../errors.js';
import { noncentralTCdf, solveMonotoneRoot, tQuantile } from '../math/special.js';

export function ttIndPower({ n1, n2, d, alpha = 0.05, alternative = 'two-sided' }) {
  if (!Number.isInteger(n1) || n1 < 2 || !Number.isInteger(n2) || n2 < 2) {
    throw new PowerLabError('DOMAIN_ERROR', 'n1 and n2 must be integers >= 2.', { n1, n2 });
  }
  assertFinitePositive(d, 'd');
  assertProbabilityOpen01(alpha, 'alpha');
  assertAlternative(alternative);

  const df = n1 + n2 - 2;
  const ncp = d * Math.sqrt((n1 * n2) / (n1 + n2));

  if (alternative === 'one-sided') {
    const tCrit = tQuantile(1 - alpha, df);
    return 1 - noncentralTCdf(tCrit, df, ncp);
  }
  const tCrit = tQuantile(1 - alpha / 2, df);
  return noncentralTCdf(-tCrit, df, ncp) + (1 - noncentralTCdf(tCrit, df, ncp));
}

export function ttIndSampleSize({ d, power, alpha = 0.05, k = 1, alternative = 'two-sided' }) {
  assertFinitePositive(d, 'd');
  assertProbabilityOpen01(power, 'power');
  assertProbabilityOpen01(alpha, 'alpha');
  assertFinitePositive(k, 'k');
  assertAlternative(alternative);

  const n1Exact = solveMonotoneRoot(
    (n1) => {
      const n2 = k * n1;
      const df = Math.max(2, n1 + n2 - 2);
      const ncp = d * Math.sqrt((n1 * n2) / (n1 + n2));
      const p =
        alternative === 'one-sided'
          ? 1 - noncentralTCdf(tQuantile(1 - alpha, df), df, ncp)
          : noncentralTCdf(-tQuantile(1 - alpha / 2, df), df, ncp) +
            (1 - noncentralTCdf(tQuantile(1 - alpha / 2, df), df, ncp));
      return p - power;
    },
    2,
    1e6,
    { label: 'PL-TT-IND-01' }
  );

  let n1 = Math.ceil(n1Exact);
  let n2 = Math.ceil(k * n1);
  while (ttIndPower({ n1, n2, d, alpha, alternative }) < power) {
    n1 += 1;
    n2 = Math.ceil(k * n1);
    if (n1 > 1e7) {
      throw new PowerLabError('NON_CONVERGENCE', 'PL-TT-IND-01 integer verification exceeded limit.', { n1 });
    }
  }

  return {
    methodId: 'PL-TT-IND-01',
    n1Exact,
    n1,
    n2,
    totalAnalyzable: n1 + n2,
    achievedPower: ttIndPower({ n1, n2, d, alpha, alternative }),
  };
}