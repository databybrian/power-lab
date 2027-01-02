// Two independent survey rounds (repeated cross-section): change in a percentage or an average.
// Percentages use the two-proportion z-test; averages use the independent t-test.
// Each round gets the same design effect. No credit is taken for returning to the same clusters.
import { prop2Power, prop2SampleSize } from './prop2.js';
import { ttIndPower, ttIndSampleSize } from './ttInd.js';
import { planDesign, effectiveSize, twoStageDeff } from '../sampling/design.js';

const need = (ok, message) => { if (!ok) throw new Error(message); };
const up = v => Math.ceil(v - 1e-9);

// Design effect for each round. In an achieved sample, class and school sizes are averages from the counts.
function deffsOf(x) {
  if (!x.two) { const d = planDesign(2, { cluster: x.cluster }).deff; return [d, d]; }
  const { icc1, icc2 } = x.two;
  if (x.mode === 'size') {
    const { m, k } = x.two;
    need(Number.isInteger(m) && m >= 1 && Number.isInteger(k) && k >= 1, 'Enter students per class and classes per school as whole numbers of 1 or more.');
    const d = twoStageDeff(m, k, icc1, icc2);
    return [d, d];
  }
  return x.counts.map(({ schools, classes, students }) => {
    need([schools, classes, students].every(v => Number.isInteger(v) && v >= 1), 'Enter schools, classes and students for each round as whole numbers.');
    need(classes >= schools && students >= classes, 'Each round needs at least one class per school and one student per class.');
    return twoStageDeff(students / classes, classes / schools, icc1, icc2);
  });
}

function twoStageRound(base, deff, r, { m, k }) {
  need(r >= 0 && r < 1, 'Enter non-response as a decimal below 1, for example 0.10.');
  const analyze = up(base * deff), approach = up(analyze / (1 - r));
  const schools = up(up(approach / m) / k), classes = schools * k;
  return { analyze, approach, schools, classes, clusters: schools, planned: classes * m };
}

export function roundsPowerAt(x, n1, n2, value = x.outcome === 'prop' ? x.p2 : x.change) {
  if (x.outcome === 'prop') return prop2Power({ n1, n2, p1: x.p1, p2: value, alpha: x.alpha });
  return value === 0 ? x.alpha : ttIndPower({ n1, n2, d: Math.abs(value) / x.sd, alpha: x.alpha });
}

function check(x) {
  need(x.alpha > 0 && x.alpha < 1, 'Enter alpha between 0 and 1.');
  if (x.mode !== 'power') need(x.power > x.alpha && x.power < 1, 'Enter a target power between alpha and 1.');
  if (x.outcome === 'prop') {
    need(x.p1 >= 0 && x.p1 <= 1, 'Enter the first-round proportion from 0 to 1.');
    if (x.mode !== 'mde') need(x.p2 >= 0 && x.p2 <= 1 && x.p2 !== x.p1, 'Enter a second-round proportion from 0 to 1 that differs from the first.');
    else need(x.p1 > 0 && x.p1 < 1, 'Enter a first-round proportion between 0 and 1.');
  } else {
    need(x.sd > 0, 'Enter a standard deviation above 0.');
    if (x.mode !== 'mde') need(Number.isFinite(x.change) && x.change !== 0, 'Enter a change other than 0.');
  }
}

// Bisection for the value nearest to "no change" that reaches the target power.
function solve(power, target, none, far) {
  if (power(far) < target) return null;
  let lo = none, hi = far;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (power(mid) < target) lo = mid; else hi = mid; }
  return hi;
}

export function roundsPlan(x) {
  check(x);
  const deffs = deffsOf(x), deff = deffs[0];
  if (x.mode === 'size') {
    const s = x.outcome === 'prop' ? prop2SampleSize({ p1: x.p1, p2: x.p2, power: x.power, alpha: x.alpha })
      : ttIndSampleSize({ d: Math.abs(x.change) / x.sd, power: x.power, alpha: x.alpha });
    const rounds = [x.r1, x.r2].map(r => x.two ? twoStageRound(s.n1, deff, r, x.two) : planDesign(s.n1, { cluster: x.cluster, r }));
    return { deff, deffs, base: s.n1, rounds, achieved: s.achievedPower };
  }
  const given = x.two ? x.counts.map(c => c.students) : [x.n1, x.n2];
  need(given.every(n => Number.isInteger(n) && n >= 2), 'Enter the participants analyzed in each round as whole numbers.');
  const worth = given.map((n, i) => Math.floor(effectiveSize(n, { deff: deffs[i] }) + 1e-9));
  need(worth.every(n => n >= 2), 'These samples are too small for the design effect entered.');
  if (x.mode === 'power') return { deff, deffs, worth, achieved: roundsPowerAt(x, ...worth) };
  const at = v => roundsPowerAt(x, ...worth, v);
  if (x.outcome === 'prop') return { deff, deffs, worth, rise: solve(at, x.power, x.p1, 1 - 1e-9), fall: solve(at, x.power, x.p1, 1e-9) };
  let far = x.sd / 10;
  while (at(far) < x.power && far < x.sd * 1000) far *= 2;
  return { deff, deffs, worth, change: solve(at, x.power, 0, far) };
}

// Required sample (or power, or smallest change) under alternative ICCs and cluster sizes.
// Each grid varies two values and holds the rest. A null cell is a combination that is not allowed.
export function roundsSensitivity(x, values) {
  const run = patch => { try { return roundsPlan({ ...x, ...patch }); } catch { return null; } };
  const grid = (rows, cols, make) => ({ rows, cols, cells: rows.map(a => cols.map(b => run(make(a, b)))) });
  if (!x.two) {
    if (!x.cluster) return [];
    return [{ row: 'm', col: 'icc', ...grid(values.m, values.icc, (m, icc) => ({ cluster: { ...x.cluster, m, icc } })) }];
  }
  const out = [{ row: 'icc1', col: 'icc2', ...grid(values.icc1, values.icc2, (icc1, icc2) => ({ two: { ...x.two, icc1, icc2 } })) }];
  // Class and school counts of an achieved sample are facts, so only planning varies them.
  if (x.mode === 'size') out.push({ row: 'm', col: 'k', ...grid(values.m, values.k, (m, k) => ({ two: { ...x.two, m, k } })) });
  return out;
}
