// Sampling design adjustments, applied to a simple-random-sample size.
// Order: design effect, finite population correction, allocation, non-response, whole clusters.
// Design effect: Eldridge, Ashby and Kerry (2006). FPC: Penn State STAT 415. Allocation: Penn State STAT 506, lesson 6.
const need = (ok, message) => { if (!ok) throw new Error(message); };
const up = v => Math.ceil(v - 1e-9);
const whole = v => Number.isInteger(v) && v >= 1;

export const designEffect = (m, icc, cv = 0) => 1 + ((cv * cv + 1) * m - 1) * icc;
// Three levels: m participants per class (secondary unit), k classes per school (primary unit).
// icc1: same class. icc2: same school, different class. Heo and Leon (2008); Teerenstra et al. (2010).
export function twoStageDeff(m, k, icc1, icc2) {
  need(m >= 1, 'Enter at least 1 participant per class (secondary unit).');
  need(k >= 1, 'Enter at least 1 class per school (secondary units per primary unit).');
  need(icc1 >= 0 && icc1 <= 1 && icc2 >= 0 && icc2 <= 1, 'Enter both ICCs as decimals from 0 to 1.');
  need(icc2 <= icc1, 'The school-level ICC cannot be higher than the class-level ICC.');
  return 1 + (m - 1) * icc1 + m * (k - 1) * icc2;
}
export const fpc = (n, N) => n / (1 + (n - 1) / N);
// Inverse of the adjustments: the simple-random-sample size that n analyzed participants are worth.
export function effectiveSize(n, { deff = 1, N = null } = {}) {
  need(N === null || n < N, 'The sample size must be smaller than the population.');
  return (N === null ? n : n * (N - 1) / (N - n)) / deff;
}

export function planDesign(base, { cluster = null, N = null, strata = null, method = 'proportional', r = 0 } = {}) {
  need(whole(base), 'The starting sample size must be a whole number.');
  need(r >= 0 && r < 1, 'Enter non-response as a decimal below 1, for example 0.10.');
  let deff = 1;
  if (cluster) {
    const { m, icc, cv = 0 } = cluster;
    need(whole(m), 'Enter people per cluster as a whole number of 1 or more.');
    need(icc >= 0 && icc <= 1, 'Enter the ICC as a decimal from 0 to 1.');
    need(cv >= 0 && cv <= 5, 'Enter the variation in cluster size (CV) from 0 to 5; use 0 for equal clusters.');
    deff = designEffect(m, icc, cv);
  }
  if (strata) {
    need(strata.length >= 2, 'Enter at least two strata.');
    need(strata.every(s => s.name && whole(s.size)), 'Each stratum needs a name and a whole-number size.');
    need(method !== 'neyman' || strata.every(s => s.sd > 0), 'Neyman allocation needs the expected spread in every stratum.');
  }
  const total = strata ? strata.reduce((a, s) => a + s.size, 0) : null;
  if (N !== null) {
    need(whole(N) && N >= 2, 'Enter the population size as a whole number of 2 or more.');
    need(total === null || total === N, `The stratum sizes add to ${total}, not to the population size entered.`);
  }
  const afterDeff = base * deff, afterFpc = N === null ? afterDeff : fpc(afterDeff, N);
  const target = up(afterFpc);
  const finish = analyze => {
    const approach = up(analyze / (1 - r)), clusters = cluster ? up(approach / cluster.m) : 0;
    return { analyze, approach, clusters, planned: cluster ? clusters * cluster.m : approach };
  };
  let rows = null, sum;
  if (strata) {
    const weight = s => method === 'neyman' ? s.size * s.sd : s.size;
    const all = strata.reduce((a, s) => a + weight(s), 0);
    rows = strata.map(s => {
      const analyze = up(target * weight(s) / all);
      need(analyze <= s.size, `The allocation asks for more people than stratum ${s.name} has.`);
      return { name: s.name, size: s.size, ...finish(analyze) };
    });
    sum = Object.fromEntries(['analyze', 'approach', 'clusters', 'planned'].map(k => [k, rows.reduce((a, x) => a + x[k], 0)]));
  } else sum = finish(target);
  const limit = N ?? total;
  const over = (limit !== null && sum.planned > limit) || (rows || []).some(x => x.planned > x.size);
  return { base, deff, afterDeff, afterFpc, rows, over, ...sum };
}
