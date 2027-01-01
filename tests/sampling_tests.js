import assert from 'node:assert/strict';
import { planDesign, effectiveSize } from '../src/engine/sampling/design.js';

// Agreed worked values: base 385, ICC 0.05, 20 per cluster, 10% non-response.
const pick = p => [p.analyze, p.approach, p.clusters];
const cluster = { m: 20, icc: 0.05 }, r = 0.1;
assert.deepEqual(pick(planDesign(385, { cluster, r })), [751, 835, 42]);
assert.deepEqual(pick(planDesign(385, { cluster, r, N: 2000 })), [547, 608, 31]);
assert.deepEqual(pick(planDesign(385, { cluster: { ...cluster, cv: 0.4 }, r })), [813, 904, 46]);
assert.deepEqual(pick(planDesign(385, { cluster: { ...cluster, cv: 0.4 }, r, N: 2000 })), [578, 643, 33]);

const strata = [[4000, .5], [3000, .4], [2000, .45], [1000, .3]].map(([size, sd], i) => ({ name: `S${i + 1}`, size, sd }));
assert.deepEqual(planDesign(400, { strata }).rows.map(x => x.analyze), [160, 120, 80, 40]);
assert.deepEqual(planDesign(400, { strata, method: 'neyman' }).rows.map(x => x.analyze), [182, 110, 82, 28]);

assert.equal(planDesign(385, {}).approach, 385);
assert.ok(Math.abs(effectiveSize(planDesign(385, { N: 2000 }).afterFpc, { N: 2000 }) - 385) < 1e-9);
assert.throws(() => planDesign(385, { cluster: { m: 20, icc: 2 } }), /ICC/);
assert.throws(() => planDesign(385, { N: 5000, strata }), /add to 10000/);
assert.throws(() => planDesign(385, { strata: [{ name: 'a', size: 5 }, { name: 'b', size: 5 }] }), /more people/);
assert.equal(planDesign(385, { N: 500, r: 0.7 }).over, true);
console.log('sampling design checks passed');
