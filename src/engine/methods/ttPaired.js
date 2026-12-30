import {
  assertAlternative,
  assertFinitePositive,
  assertProbabilityOpen01,
  PowerLabError,
} from '../errors.js';
import { noncentralTCdf, solveMonotoneRoot, tQuantile } from '../math/special.js';

export function ttPairedPower({ n, dz, alpha = 0.05, alternative = 'two-sided' }) {
  if (!Number.isInteger(n) || n < 2) {
    throw new PowerLabError('DOMAIN_ERROR', 'n must be an integer >= 2.', { n });
  }
  assertFinitePositive(dz, 'dz');
  assertProbabilityOpen01(alpha, 'alpha');
  assertAlternative(alternative);

  const df = n - 1;
  const ncp = dz * Math.sqrt(n);

  if (alternative === 'one-sided') {
    const tCrit = tQuantile(1 - alpha, df);
    return 1 - noncentralTCdf(tCrit, df, ncp);
  }
  const tCrit = tQuantile(1 - alpha / 2, df);
  return noncentralTCdf(-tCrit, df, ncp) + (1 - noncentralTCdf(tCrit, df, ncp));
}

export function ttPairedSampleSize({ dz, power, alpha = 0.05, alternative = 'two-sided' }) {
  assertFinitePositive(dz, 'dz');
  assertProbabilityOpen01(power, 'power');
  assertProbabilityOpen01(alpha, 'alpha');
  assertAlternative(alternative);

  const nExact = solveMonotoneRoot(
    (n) => ttPairedPower({ n: Math.max(2, Math.round(n)), dz, alpha, alternative }) - power,
    2,
    1e6,
    { label: 'PL-TT-PAIRED-01' }
  );

  let n = Math.ceil(nExact);
  while (ttPairedPower({ n, dz, alpha, alternative }) < power) {
    n += 1;
    if (n > 1e7) {
      throw new PowerLabError('NON_CONVERGENCE', 'PL-TT-PAIRED-01 integer verification exceeded limit.', { n });
    }
  }

  return {
    methodId: 'PL-TT-PAIRED-01',
    nExact,
    n,
    totalAnalyzable: n,
    achievedPower: ttPairedPower({ n, dz, alpha, alternative }),
  };
}