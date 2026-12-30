import {
  assertFinitePositive,
  assertProbabilityOpen01,
  PowerLabError,
} from '../errors.js';
import { fQuantile, noncentralFCdf, solveMonotoneRoot } from '../math/special.js';

export function anova1wPower({ nPerGroup, groups, f, alpha = 0.05 }) {
  if (!Number.isInteger(groups) || groups < 2) {
    throw new PowerLabError('DOMAIN_ERROR', 'groups must be an integer >= 2.', { groups });
  }
  if (!Number.isInteger(nPerGroup) || nPerGroup < 2) {
    throw new PowerLabError('DOMAIN_ERROR', 'nPerGroup must be an integer >= 2.', { nPerGroup });
  }
  assertFinitePositive(f, 'f');
  assertProbabilityOpen01(alpha, 'alpha');

  const df1 = groups - 1;
  const df2 = groups * (nPerGroup - 1);
  const lambda = groups * nPerGroup * f * f;
  const fCrit = fQuantile(1 - alpha, df1, df2);
  return 1 - noncentralFCdf(fCrit, df1, df2, lambda);
}

export function anova1wSampleSize({ groups, f, power, alpha = 0.05 }) {
  if (!Number.isInteger(groups) || groups < 2) {
    throw new PowerLabError('DOMAIN_ERROR', 'groups must be an integer >= 2.', { groups });
  }
  assertFinitePositive(f, 'f');
  assertProbabilityOpen01(power, 'power');
  assertProbabilityOpen01(alpha, 'alpha');

  const nExact = solveMonotoneRoot(
    (n) => anova1wPower({ nPerGroup: Math.max(2, Math.round(n)), groups, f, alpha }) - power,
    2,
    1e5,
    { label: 'PL-ANOVA-1W-01' }
  );

  let nPerGroup = Math.ceil(nExact);
  while (anova1wPower({ nPerGroup, groups, f, alpha }) < power) {
    nPerGroup += 1;
    if (nPerGroup > 1e6) {
      throw new PowerLabError('NON_CONVERGENCE', 'PL-ANOVA-1W-01 integer verification exceeded limit.', { nPerGroup });
    }
  }

  return {
    methodId: 'PL-ANOVA-1W-01',
    nPerGroupExact: nExact,
    nPerGroup,
    totalAnalyzable: groups * nPerGroup,
    achievedPower: anova1wPower({ nPerGroup, groups, f, alpha }),
  };
}