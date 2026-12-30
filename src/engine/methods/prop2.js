import {
  assertAlternative,
  assertFinitePositive,
  assertProbabilityClosed01,
  assertProbabilityOpen01,
  assertPowerAboveAlpha,
  PowerLabError,
} from '../errors.js';
import { normalCdf, normalSurvival, normalQuantile } from '../math/special.js';

export function cohensH(p1, p2, alternative = 'two-sided') {
  assertProbabilityClosed01(p1, 'p1');
  assertProbabilityClosed01(p2, 'p2');
  assertAlternative(alternative);

  const hSigned = 2 * Math.asin(Math.sqrt(p1)) - 2 * Math.asin(Math.sqrt(p2));
  return alternative === 'two-sided' ? Math.abs(hSigned) : hSigned;
}

// Primary PL-PROP-2-01 power: Cohen's h arcsine-square-root approximation (no continuity correction).
export function prop2ArcsinePower({ n1, n2, h, alpha = 0.05, alternative = 'two-sided' }) {
  if (!Number.isInteger(n1) || n1 < 1 || !Number.isInteger(n2) || n2 < 1) {
    throw new PowerLabError('DOMAIN_ERROR', 'n1 and n2 must be integers >= 1.', { n1, n2 });
  }
  if (typeof h !== 'number' || !Number.isFinite(h) || h === 0) {
    throw new PowerLabError('DOMAIN_ERROR', 'h must be a non-zero finite number.', { h });
  }
  assertProbabilityOpen01(alpha, 'alpha');
  assertAlternative(alternative);

  const nEff = (2 * n1 * n2) / (n1 + n2);
  if (alternative === 'one-sided') {
    const zAlpha = normalQuantile(1 - alpha);
    return normalCdf(h * Math.sqrt(nEff / 2) - zAlpha);
  }
  const zAlpha2 = normalQuantile(1 - alpha / 2);
  const hAbs = Math.abs(h);
  return (
    normalSurvival(zAlpha2 - hAbs * Math.sqrt(nEff / 2)) +
    normalCdf(-hAbs * Math.sqrt(nEff / 2) - zAlpha2)
  );
}

export function prop2SampleSize({
  p1,
  p2,
  power,
  alpha = 0.05,
  k = 1,
  alternative = 'two-sided',
}) {
  assertPowerAboveAlpha(power, alpha);
  assertFinitePositive(k, 'k');
  assertAlternative(alternative);

  const h = cohensH(p1, p2, alternative);
  if (h === 0) {
    throw new PowerLabError('DOMAIN_ERROR', 'p1 and p2 must differ; Cohen\'s h is zero.', { p1, p2, h });
  }
  if (alternative === 'one-sided' && h <= 0) {
    throw new PowerLabError(
      'DOMAIN_ERROR',
      'One-sided h must be > 0 for p1 > p2 under declared convention; check p1 and p2.',
      { p1, p2, h }
    );
  }

  const hAbs = Math.abs(h);
  const zAlpha = alternative === 'one-sided' ? normalQuantile(1 - alpha) : normalQuantile(1 - alpha / 2);
  const zBeta = normalQuantile(power);
  const n1Exact = ((1 + 1 / k) * (zAlpha + zBeta) ** 2) / (hAbs * hAbs);

  const minN1 = Math.max(2, Math.ceil(2 / k));
  let n1 = Math.max(minN1, Math.ceil(n1Exact));
  let n2 = Math.ceil(k * n1);
  while (prop2ArcsinePower({ n1, n2, h, alpha, alternative }) < power) {
    n1 += 1;
    n2 = Math.ceil(k * n1);
    if (n1 > 1e7) {
      throw new PowerLabError('NON_CONVERGENCE', 'PL-PROP-2-01 integer verification exceeded limit.', { n1 });
    }
  }

  const powerBelow = n1 > minN1 ? prop2ArcsinePower({ n1: n1 - 1, n2: Math.ceil(k * (n1 - 1)), h, alpha, alternative }) : null;

  return {
    methodId: 'PL-PROP-2-01',
    formulation: 'cohens_h_arcsine_no_continuity_correction',
    h,
    n1Exact,
    n1,
    n2,
    totalAnalyzable: n1 + n2,
    achievedPower: prop2ArcsinePower({ n1, n2, h, alpha, alternative }),
    belowTargetAtN1Minus1: powerBelow == null ? null : powerBelow < power,
    minimumAtBoundary: n1 === minN1 && n1Exact < minN1,
  };
}

// Separate alternative method: unpooled normal approximation (NEVER silently substituted).
export function prop2UnpooledNormalPower({ n1, n2, p1, p2, alpha = 0.05, alternative = 'two-sided' }) {
  if (!Number.isInteger(n1) || n1 < 1 || !Number.isInteger(n2) || n2 < 1) {
    throw new PowerLabError('DOMAIN_ERROR', 'n1 and n2 must be integers >= 1.', { n1, n2 });
  }
  assertProbabilityClosed01(p1, 'p1');
  assertProbabilityClosed01(p2, 'p2');
  assertProbabilityOpen01(alpha, 'alpha');
  assertAlternative(alternative);

  const se = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  if (se === 0) {
    throw new PowerLabError('DOMAIN_ERROR', 'Unpooled standard error is 0 for boundary proportions.', { p1, p2 });
  }
  const signedDelta = (p1 - p2) / se;
  if (alternative === 'one-sided') {
    return normalCdf(signedDelta - normalQuantile(1 - alpha));
  }
  const delta = Math.abs(signedDelta);
  const z = normalQuantile(1 - alpha / 2);
  return normalSurvival(z - delta) + normalCdf(-delta - z);
}