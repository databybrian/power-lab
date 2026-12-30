import assert from 'node:assert/strict';
import { ttWelchPower, ttWelchSampleSize } from '../src/engine/methods/ttWelch.js';
import { PowerLabError } from '../src/engine/errors.js';

function near(actual, expected, tolerance, label) {
  assert.ok(Math.abs(actual - expected) <= tolerance, label + ': ' + actual + ' vs ' + expected);
}
function domainError(fn, label) {
  assert.throws(fn, (error) => error instanceof PowerLabError && error.code === 'DOMAIN_ERROR', label);
}

const balanced = ttWelchSampleSize({ meanDiff: 5, sd1: 10, sd2: 15, alpha: 0.05, power: 0.8, k: 1 });
assert.equal(balanced.n1, 104);
assert.equal(balanced.n2, 104);
near(balanced.n1Exact, 103.1476638934, 1e-4, 'balanced exact n1');
near(balanced.achievedPower, 0.803253201842842, 1e-4, 'balanced achieved power');
assert.ok(ttWelchPower({ n1: 103, n2: 103, meanDiff: 5, sd1: 10, sd2: 15, alpha: 0.05 }) < 0.8);

const unequal = ttWelchSampleSize({ meanDiff: 5, sd1: 10, sd2: 15, alpha: 0.05, power: 0.8, k: 1.5 });
assert.equal(unequal.n1, 80);
assert.equal(unequal.n2, 120);
near(unequal.n1Exact, 79.2642632534, 1e-4, 'unequal exact n1');
near(unequal.achievedPower, 0.8036474882007625, 1e-4, 'unequal achieved power');
assert.ok(ttWelchPower({ n1: 79, n2: 119, meanDiff: 5, sd1: 10, sd2: 15, alpha: 0.05 }) < 0.8);

const second = ttWelchSampleSize({ meanDiff: 3, sd1: 8, sd2: 12, alpha: 0.05, power: 0.8, k: 2 });
assert.equal(second.n1, 120);
assert.equal(second.n2, 240);
near(second.achievedPower, 0.8022900497228147, 1e-4, 'second unequal-variance case');

domainError(() => ttWelchSampleSize({ meanDiff: 0, sd1: 10, sd2: 15, power: 0.8 }), 'zero mean difference');
domainError(() => ttWelchSampleSize({ meanDiff: 5, sd1: 0, sd2: 15, power: 0.8 }), 'zero group SD');
domainError(() => ttWelchSampleSize({ meanDiff: 5, sd1: 10, sd2: 15, power: 0.05, alpha: 0.05 }), 'target power equals alpha');

console.log('Power Lab Welch t-test checks passed.');
