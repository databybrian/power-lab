// Two independent survey rounds (repeated cross-section): change in a percentage or an average.
// Percentages use the two-proportion z-test; averages use the independent t-test.
// Each round gets the same design effect. No credit is taken for returning to the same clusters.
import { prop2Power, prop2SampleSize } from './prop2.js';
import { ttIndPower, ttIndSampleSize } from './ttInd.js';
import { planDesign, effectiveSize } from '../sampling/design.js';

const need = (ok, message) => { if (!ok) throw new Error(message); };
const deffOf = x => planDesign(2, { cluster: x.cluster }).deff;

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
  const deff = deffOf(x);
  if (x.mode === 'size') {
    const s = x.outcome === 'prop' ? prop2SampleSize({ p1: x.p1, p2: x.p2, power: x.power, alpha: x.alpha })
      : ttIndSampleSize({ d: Math.abs(x.change) / x.sd, power: x.power, alpha: x.alpha });
    const rounds = [x.r1, x.r2].map(r => planDesign(s.n1, { cluster: x.cluster, r }));
    return { deff, base: s.n1, rounds, achieved: s.achievedPower };
  }
  const given = [x.n1, x.n2];
  need(given.every(n => Number.isInteger(n) && n >= 2), 'Enter the participants analyzed in each round as whole numbers.');
  const worth = given.map(n => Math.floor(effectiveSize(n, { deff }) + 1e-9));
  need(worth.every(n => n >= 2), 'These samples are too small for the design effect entered.');
  if (x.mode === 'power') return { deff, worth, achieved: roundsPowerAt(x, ...worth) };
  const at = v => roundsPowerAt(x, ...worth, v);
  if (x.outcome === 'prop') return { deff, worth, rise: solve(at, x.power, x.p1, 1 - 1e-9), fall: solve(at, x.power, x.p1, 1e-9) };
  let far = x.sd / 10;
  while (at(far) < x.power && far < x.sd * 1000) far *= 2;
  return { deff, worth, change: solve(at, x.power, 0, far) };
}
