import { PowerLabError, assertProbabilityOpen01, assertProbabilityClosed01 } from '../engine/errors.js';

const SQRT2 = Math.SQRT2;
const SQRT2PI = Math.sqrt(2 * Math.PI);

export function erf(x) {
  if (typeof x !== 'number' || !Number.isFinite(x)) {
    throw new PowerLabError('DOMAIN_ERROR', 'erf requires a finite number.', { x });
  }
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

function erfcApprox(x) {
  if (x === 0) return 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.5 * ax);
  const tail = t * Math.exp(
    -ax * ax - 1.26551223 +
    t * (1.00002368 +
    t * (0.37409196 +
    t * (0.09678418 +
    t * (-0.18628806 +
    t * (0.27886807 +
    t * (-1.13520398 +
    t * (1.48851587 +
    t * (-0.82215223 +
    t * 0.17087277))))))))
  );
  return x >= 0 ? tail : 2 - tail;
}

export function normalCdf(z) {
  if (typeof z !== 'number' || !Number.isFinite(z)) {
    throw new PowerLabError('DOMAIN_ERROR', 'normalCdf requires a finite number.', { z });
  }
  return z >= 0 ? 1 - 0.5 * erfcApprox(z / SQRT2) : 0.5 * erfcApprox(-z / SQRT2);
}

export function normalSurvival(z) {
  if (typeof z !== 'number' || !Number.isFinite(z)) {
    throw new PowerLabError('DOMAIN_ERROR', 'normalSurvival requires a finite number.', { z });
  }
  return z >= 0 ? 0.5 * erfcApprox(z / SQRT2) : 1 - 0.5 * erfcApprox(-z / SQRT2);
}

// Acklam's rational approximation with one Halley refinement step.
export function normalQuantile(p) {
  if (typeof p !== 'number' || !Number.isFinite(p) || p <= 0 || p >= 1) {
    throw new PowerLabError('DOMAIN_ERROR', 'normalQuantile requires p in (0, 1).', { p });
  }
  if (p > 0.5) return -normalQuantile(1 - p);

  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.383577518672690e2, -3.066479806614716e1, 2.506628277459239e0,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838e0,
    -2.549732539343734e0, 4.374664141464968e0, 2.938163982698783e0,
  ];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996e0, 3.754408661907416e0];

  const plow = 0.02425;
  const phigh = 1 - plow;
  let q;
  let x;

  if (p < plow) {
    q = Math.sqrt(-2 * Math.log(p));
    x =
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= phigh) {
    q = p - 0.5;
    const r = q * q;
    x =
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    x = -(
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }

  // One Halley refinement step for tail precision.
  const err = normalCdf(x) - p;
  const pdf = Math.exp(-0.5 * x * x) / SQRT2PI;
  if (pdf > 0) {
    x -= err / pdf;
  }
  return x;
}

export function logGamma(z) {
  if (typeof z !== 'number' || !Number.isFinite(z) || z <= 0) {
    throw new PowerLabError('DOMAIN_ERROR', 'logGamma requires z > 0.', { z });
  }
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zm = z - 1;
  let x = p[0];
  for (let i = 1; i < p.length; i += 1) {
    x += p[i] / (zm + i);
  }
  const t = zm + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zm + 0.5) * Math.log(t) - t + Math.log(x);
}

// Regularized incomplete beta I_x(a, b) via Lentz continued fraction.
export function regularizedIncompleteBeta(x, a, b) {
  assertProbabilityClosed01(x, 'x');
  if (a <= 0 || b <= 0 || !Number.isFinite(a) || !Number.isFinite(b)) {
    throw new PowerLabError('DOMAIN_ERROR', 'Beta shape parameters must be positive.', { a, b });
  }
  if (x === 0) return 0;
  if (x === 1) return 1;

  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x)
  );
  if (!Number.isFinite(bt)) {
    throw new PowerLabError('NON_CONVERGENCE', 'Beta weight overflowed.', { x, a, b });
  }

  const swap = x > (a + 1) / (a + b + 2);
  const xx = swap ? 1 - x : x;
  const aa = swap ? b : a;
  const bb = swap ? a : b;

  const maxIter = 400;
  const eps = 1e-13;
  const tiny = 1e-30;
  let c = 1;
  let d = 1 - ((aa + bb) * xx) / (aa + 1);
  if (Math.abs(d) < tiny) d = tiny;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= maxIter; m += 1) {
    const m2 = 2 * m;
    let aaNum = (m * (bb - m) * xx) / ((aa + m2 - 1) * (aa + m2));
    d = 1 + aaNum * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aaNum / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    h *= d * c;

    aaNum = (-(aa + m) * (aa + bb + m) * xx) / ((aa + m2) * (aa + m2 + 1));
    d = 1 + aaNum * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aaNum / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const del = d * c;
    h *= del;

    if (Math.abs(del - 1) < eps) {
      const val = swap ? 1 - (bt * h) / aa : (bt * h) / aa;
      return Math.min(1, Math.max(0, val));
    }
  }

  throw new PowerLabError('NON_CONVERGENCE', 'Incomplete beta continued fraction did not converge.', {
    x, a, b,
  });
}

export function tCdf(t, df) {
  if (df <= 0 || !Number.isFinite(df)) {
    throw new PowerLabError('DOMAIN_ERROR', 'tCdf requires df > 0.', { df });
  }
  if (!Number.isFinite(t)) {
    throw new PowerLabError('DOMAIN_ERROR', 'tCdf requires finite t.', { t });
  }
  const x = df / (df + t * t);
  const ib = regularizedIncompleteBeta(x, 0.5 * df, 0.5);
  return t >= 0 ? 1 - 0.5 * ib : 0.5 * ib;
}

export function tQuantile(p, df) {
  assertProbabilityOpen01(p, 'p');
  if (df <= 0 || !Number.isFinite(df)) {
    throw new PowerLabError('DOMAIN_ERROR', 'tQuantile requires df > 0.', { df });
  }
  // Heavy-tailed low-df distributions can have quantiles far beyond a normal-based fixed bracket.
  let lo = -2;
  let hi = 2;
  while (tCdf(lo, df) > p) {
    lo *= 2;
    if (lo < -1e12) throw new PowerLabError('NON_CONVERGENCE', 'tQuantile lower bracket search failed.', { p, df, lo });
  }
  while (tCdf(hi, df) < p) {
    hi *= 2;
    if (hi > 1e12) throw new PowerLabError('NON_CONVERGENCE', 'tQuantile upper bracket search failed.', { p, df, hi });
  }
  return solveMonotoneRoot((t) => tCdf(t, df) - p, lo, hi, { label: 'tQuantile', fTol: 1e-14, xTol: 1e-10 });
}

// Non-central t CDF via Poisson-weighted beta mixture (with explicit non-convergence guard).
// Non-central t CDF by integrating the conditional normal distribution over chi-square(df).
// The log-chi-square transform keeps the integrand stable near zero and for large df.
export function noncentralTCdf(t, df, ncp) {
  if (df <= 0 || !Number.isFinite(df) || !Number.isFinite(t) || !Number.isFinite(ncp)) {
    throw new PowerLabError('DOMAIN_ERROR', 'Invalid noncentral t arguments.', { t, df, ncp });
  }
  if (ncp === 0) return tCdf(t, df);

  const shape = df / 2;
  const logConstant = -shape * Math.log(2) - logGamma(shape);
  const center = Math.log(df);
  const halfWidth = 24 * Math.sqrt(2 / df);
  const lower = center - halfWidth;
  const upper = center + halfWidth;
  const intervals = 32768;
  const step = (upper - lower) / intervals;

  const integrand = (logV) => {
    const v = Math.exp(logV);
    const logDensityTimesJacobian = shape * logV - v / 2 + logConstant;
    if (logDensityTimesJacobian < -745) return 0;
    const conditional = normalCdf(t * Math.sqrt(v / df) - ncp);
    return conditional * Math.exp(logDensityTimesJacobian);
  };

  let sum = integrand(lower) + integrand(upper);
  for (let i = 1; i < intervals; i += 1) {
    sum += (i % 2 === 0 ? 2 : 4) * integrand(lower + i * step);
  }
  const result = (sum * step) / 3;
  if (!Number.isFinite(result) || result < -1e-10 || result > 1 + 1e-10) {
    throw new PowerLabError('NON_CONVERGENCE', 'Non-central t integration returned an invalid probability.', { t, df, ncp, result });
  }
  return Math.min(1, Math.max(0, result));
}

function noncentralFProbability(f, df1, df2, ncp, upperTail = false) {
  if (df1 <= 0 || df2 <= 0 || !Number.isFinite(df1) || !Number.isFinite(df2)) {
    throw new PowerLabError('DOMAIN_ERROR', 'noncentral F requires positive degrees of freedom.', { df1, df2 });
  }
  if (ncp < 0 || !Number.isFinite(ncp) || !Number.isFinite(f)) {
    throw new PowerLabError('DOMAIN_ERROR', 'noncentral F requires finite f and ncp >= 0.', { f, ncp });
  }
  if (f <= 0) return upperTail ? 1 : 0;

  const lambda = 0.5 * ncp;
  const x = (df1 * f) / (df1 * f + df2);
  let weight = Math.exp(-lambda);
  if (weight === 0 && lambda > 700) {
    throw new PowerLabError('NON_CONVERGENCE', 'Non-central F NCP exceeds stable Poisson-mixture range in this engine.', { f, df1, df2, ncp });
  }

  const betaTerm = (j) => upperTail
    ? regularizedIncompleteBeta(1 - x, 0.5 * df2, 0.5 * df1 + j)
    : regularizedIncompleteBeta(x, 0.5 * df1 + j, 0.5 * df2);
  let sum = weight * betaTerm(0);
  let totalWeight = weight;
  const maxTerms = 2000;

  for (let j = 1; j <= maxTerms; j += 1) {
    weight *= lambda / j;
    totalWeight += weight;
    sum += weight * betaTerm(j);
    if (weight < 1e-13 * Math.max(1, totalWeight) && 1 - totalWeight < 1e-12) {
      return Math.min(1, Math.max(0, sum));
    }
  }

  throw new PowerLabError('NON_CONVERGENCE', 'noncentral F mixture did not converge.', {
    f, df1, df2, ncp, maxTerms,
  });
}

export function noncentralFCdf(f, df1, df2, ncp) {
  return noncentralFProbability(f, df1, df2, ncp, false);
}

export function noncentralFSurvival(f, df1, df2, ncp) {
  return noncentralFProbability(f, df1, df2, ncp, true);
}

export function fQuantileUpperTail(alpha, df1, df2) {
  assertProbabilityOpen01(alpha, 'alpha');
  let hi = 4;
  while (noncentralFSurvival(hi, df1, df2, 0) > alpha) {
    hi *= 2;
    if (hi > 1e12) {
      throw new PowerLabError('NON_CONVERGENCE', 'fQuantileUpperTail upper bracket search failed.', { alpha, df1, df2 });
    }
  }
  return solveMonotoneRoot((f) => noncentralFSurvival(f, df1, df2, 0) - alpha, 0, hi, { label: 'fQuantileUpperTail', fTol: 1e-14, xTol: 1e-9 });
}

export function fQuantile(p, df1, df2) {
  assertProbabilityOpen01(p, 'p');
  let hi = 4;
  while (noncentralFCdf(hi, df1, df2, 0) < p) {
    hi *= 2;
    if (hi > 1e9) {
      throw new PowerLabError('NON_CONVERGENCE', 'fQuantile upper bracket search failed.', { p, df1, df2 });
    }
  }
  return solveMonotoneRoot((f) => noncentralFCdf(f, df1, df2, 0) - p, 0, hi, { label: 'fQuantile' });
}

export function solveMonotoneRoot(fn, lo, hi, { tol = 1e-9, fTol = tol, xTol = tol, maxIter = 160, label = 'root' } = {}) {
  let a = lo;
  let b = hi;
  let fa = fn(a);
  let fb = fn(b);

  if (!Number.isFinite(fa) || !Number.isFinite(fb)) {
    throw new PowerLabError('NON_CONVERGENCE', `${label}: non-finite bracket endpoints.`, { a, b, fa, fb });
  }
  if (fa === 0) return a;
  if (fb === 0) return b;
  if (fa * fb > 0) {
    throw new PowerLabError('NON_CONVERGENCE', `${label}: root not bracketed.`, { a, b, fa, fb });
  }

  for (let i = 0; i < maxIter; i += 1) {
    const mid = 0.5 * (a + b);
    const fmid = fn(mid);
    if (!Number.isFinite(fmid)) {
      throw new PowerLabError('NON_CONVERGENCE', `${label}: non-finite midpoint evaluation.`, { mid, fmid });
    }
    if (Math.abs(fmid) < fTol || Math.abs(b - a) <= xTol * Math.max(1, Math.abs(mid))) {
      return mid;
    }
    if (fa * fmid <= 0) {
      b = mid;
      fb = fmid;
    } else {
      a = mid;
      fa = fmid;
    }
  }

  throw new PowerLabError('NON_CONVERGENCE', `${label}: solver reached max iterations.`, {
    a, b, maxIter,
  });
}