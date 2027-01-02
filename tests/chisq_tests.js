import assert from 'node:assert/strict';
import { chiIndSampleSize, chiIndPower, chiGofSampleSize, chiGofPower, parseProportions } from '../src/engine/methods/chisq.js';

const base = { alpha: 0.05, power: 0.8 };
// Agreed worked values (assumed inputs), cross-checked with SciPy.
for (const [got, n, pw] of [
  [chiIndSampleSize({ ...base, rows: 2, cols: 2, w: 0.3 }), 88, 0.8035],
  [chiIndSampleSize({ ...base, rows: 2, cols: 3, w: 0.3 }), 108, 0.8037],
  [chiIndSampleSize({ ...base, rows: 3, cols: 3, w: 0.3 }), 133, 0.8013],
  [chiGofSampleSize({ ...base, categories: 3, w: 0.3 }), 108, 0.8037],
  [chiGofSampleSize({ ...base, categories: 3, w: 0.258 }), 145, 0.8007]
]) {
  assert.equal(got.n, n);
  assert.ok(Math.abs(got.achievedPower - pw) < 2e-4, `${got.achievedPower} vs ${pw}`);
}
assert.ok(chiIndPower({ rows: 3, cols: 3, n: 132, w: 0.3 }) < 0.8);
assert.ok(chiGofPower({ categories: 2, n: 87, w: 0.3 }) < 0.8);
for (const bad of [{ rows: 1, cols: 2, w: 0.3 }, { rows: 2.5, cols: 2, w: 0.3 }, { rows: 2, cols: 2, w: 0 }]) assert.throws(() => chiIndSampleSize({ ...base, ...bad }));
assert.throws(() => chiIndSampleSize({ rows: 2, cols: 2, w: 0.3, alpha: 0.05, power: 0.05 }));
assert.deepEqual(parseProportions('0.3, 0.4, 0.3'), [0.3, 0.4, 0.3]);
assert.equal(parseProportions('0.333, 0.333, 0.333').length, 3);
for (const bad of ['1', '0.5, 0.4', '0.5, 0.5, 0', 'a, b']) assert.throws(() => parseProportions(bad));
console.log('chi-square checks passed');
