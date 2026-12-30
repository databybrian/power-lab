import assert from 'node:assert/strict';
import { ttOnePower, ttOneSampleSize } from '../src/engine/methods/ttOne.js';
import { PowerLabError } from '../src/engine/errors.js';

function near(actual, expected, tolerance, label) {
  assert.ok(Math.abs(actual - expected) <= tolerance, label + ': ' + actual + ' vs ' + expected);
}
function domainError(fn, label) {
  assert.throws(fn, (error) => error instanceof PowerLabError && error.code === 'DOMAIN_ERROR', label);
}

const two = ttOneSampleSize({ d: 0.5, alpha: 0.05, power: 0.8, alternative: 'two-sided' });
assert.equal(two.n, 34);
near(two.nExact, 33.36713118431779, 1e-6, 'two-sided exact n');
near(two.achievedPower, 0.8077775012792737, 1e-4, 'two-sided rounded power');
assert.ok(ttOnePower({ n: 33, d: 0.5, alpha: 0.05 }) < 0.8);

const greater = ttOneSampleSize({ d: 0.5, alpha: 0.05, power: 0.8, alternative: 'greater' });
assert.equal(greater.n, 27);
near(greater.achievedPower, 0.811831551708168, 1e-4, 'greater rounded power');
assert.ok(ttOnePower({ n: 26, d: 0.5, alpha: 0.05, alternative: 'greater' }) < 0.8);

const less = ttOneSampleSize({ d: -0.5, alpha: 0.05, power: 0.8, alternative: 'less' });
assert.equal(less.n, 27);
near(less.achievedPower, 0.811831551708168, 1e-4, 'less rounded power');
assert.ok(ttOnePower({ n: 26, d: -0.5, alpha: 0.05, alternative: 'less' }) < 0.8);

const small = ttOneSampleSize({ d: 0.2, alpha: 0.05, power: 0.8 });
assert.equal(small.n, 199);
near(small.achievedPower, 0.8016910240370655, 1e-4, 'small effect rounded power');

domainError(() => ttOneSampleSize({ d: 0, power: 0.8 }), 'zero effect');
domainError(() => ttOneSampleSize({ d: -0.5, power: 0.8, alternative: 'greater' }), 'wrong effect direction');
domainError(() => ttOneSampleSize({ d: 0.5, power: 0.8, alternative: 'less' }), 'wrong less direction');
domainError(() => ttOneSampleSize({ d: 0.5, power: 0.05, alpha: 0.05 }), 'target power at alpha');

console.log('Power Lab one-sample t-test checks passed.');
