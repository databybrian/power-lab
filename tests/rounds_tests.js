import assert from 'node:assert/strict';
import { roundsPlan, roundsSensitivity } from '../src/engine/methods/rounds.js';
import { effectiveSize, twoStageDeff } from '../src/engine/sampling/design.js';

// Agreed worked values (all assumed): 40% to 50%, alpha 0.05, power 0.80, ICC 0.05, 30 per cluster.
const x = { outcome: 'prop', mode: 'size', p1: 0.4, p2: 0.5, alpha: 0.05, power: 0.8, r1: 0.1, r2: 0.1, cluster: { m: 30, icc: 0.05 } };
const size = roundsPlan(x);
assert.equal(size.base, 388);
assert.ok(Math.abs(size.deff - 2.45) < 1e-9);
assert.deepEqual(size.rounds.map(r => [r.analyze, r.approach, r.clusters, r.planned]), Array(2).fill([951, 1057, 36, 1080]));

const fixed = { ...x, mode: 'power', n1: 1070, n2: 1420 };
assert.equal(roundsPlan({ ...fixed, cluster: null }).achieved.toFixed(3), '0.999');
assert.deepEqual(roundsPlan(fixed).worth, [436, 579]);
assert.equal(roundsPlan(fixed).achieved.toFixed(3), '0.888');
assert.equal(roundsPlan({ ...fixed, mode: 'mde', cluster: null }).rise.toFixed(3), '0.456');
assert.equal(roundsPlan({ ...fixed, mode: 'mde' }).rise.toFixed(3), '0.488');

// Averages: d = 0.25 needs the same n as the independent t-test.
assert.equal(roundsPlan({ outcome: 'mean', mode: 'size', change: 0.5, sd: 2, alpha: 0.05, power: 0.8, r1: 0, r2: 0, cluster: null }).base, 253);
assert.ok(roundsPlan({ outcome: 'mean', mode: 'mde', sd: 2, alpha: 0.05, power: 0.8, n1: 253, n2: 253, cluster: null }).change <= 0.5);
assert.equal(roundsPlan({ ...fixed, mode: 'mde', p1: 0.99, n1: 20, n2: 20, cluster: null }).rise, null);
assert.throws(() => roundsPlan({ ...x, p2: 0.4 }), /differs/);
console.log('two-round checks passed');

// Two stages (all assumed): 30 per class, 2 classes per school, ICC 0.05 and 0.03.
const two = { ...x, cluster: null, two: { m: 30, k: 2, icc1: 0.05, icc2: 0.03 } };
const plan2 = roundsPlan(two);
assert.ok(Math.abs(plan2.deff - 3.35) < 1e-9);
assert.deepEqual(plan2.rounds.map(r => [r.analyze, r.approach, r.schools, r.classes, r.planned]), Array(2).fill([1300, 1445, 25, 50, 1500]));
// Achieved: the counts give the averages for each round separately.
const counts = [{ schools: 18, classes: 36, students: 1080 }, { schools: 24, classes: 48, students: 1440 }];
const done = roundsPlan({ ...two, mode: 'power', two: { icc1: 0.05, icc2: 0.03 }, counts });
assert.deepEqual(done.worth, [322, 429]);
assert.ok(done.deffs.every(d => Math.abs(d - 3.35) < 1e-9));
assert.equal(Math.floor(effectiveSize(1070, { deff: 3.35 })), 319);
assert.equal(Math.floor(effectiveSize(1420, { deff: 3.35 })), 423);
// Equal ICCs collapse to the one-stage formula; one class per school ignores the school ICC.
assert.ok(Math.abs(twoStageDeff(30, 2, 0.05, 0.05) - (1 + 59 * 0.05)) < 1e-9);
assert.ok(Math.abs(twoStageDeff(30, 1, 0.05, 0.03) - 2.45) < 1e-9);
assert.throws(() => twoStageDeff(30, 2, 0.03, 0.05), /cannot be higher/);
const grids = roundsSensitivity(two, { icc1: [0.05, 0.1], icc2: [0.03, 0.08], m: [30], k: [2] });
assert.equal(grids.length, 2);
assert.equal(grids[0].cells[0][1], null);
assert.equal(grids[1].cells[0][0].rounds[0].analyze, 1300);
console.log('two-stage checks passed');
