import assert from 'node:assert/strict';
import { mcnemarPower, mcnemarSampleSize } from '../src/engine/methods/propPaired.js';
import { PowerLabError } from '../src/engine/errors.js';

function near(actual, expected, tolerance, label) {
  assert.ok(Math.abs(actual - expected) <= tolerance, label + ': ' + actual + ' vs ' + expected);
}
function domainError(fn, label) {
  assert.throws(fn, (error) => error instanceof PowerLabError && error.code === 'DOMAIN_ERROR', label);
}

near(mcnemarPower({ nPairs: 56, p12: 0.15, p21: 0.45, alpha: 0.05 }), 0.8053944779169214, 1e-8, 'two-sided exact power');
near(mcnemarPower({ nPairs: 55, p12: 0.15, p21: 0.45, alpha: 0.05 }), 0.7966332862397647, 1e-8, 'two-sided power below minimum');
const two = mcnemarSampleSize({ p12: 0.15, p21: 0.45, alpha: 0.05, power: 0.8 });
assert.equal(two.nPairs, 56);
near(two.achievedPower, 0.8053944779169214, 1e-8, 'two-sided rounded power');
near(two.previousPower, 0.7966332862397647, 1e-8, 'two-sided previous pair count');

const greater = mcnemarSampleSize({ p12: 0.45, p21: 0.15, alpha: 0.05, power: 0.8, alternative: 'greater' });
assert.equal(greater.nPairs, 44);
near(greater.achievedPower, 0.8009633700133241, 1e-8, 'one-sided greater power');
near(greater.previousPower, 0.791115812384437, 1e-8, 'one-sided previous pair count');

domainError(() => mcnemarSampleSize({ p12: 0.2, p21: 0.2, power: 0.8 }), 'no paired difference');
domainError(() => mcnemarSampleSize({ p12: 0.1, p21: 0.3, power: 0.8, alternative: 'greater' }), 'wrong greater direction');
domainError(() => mcnemarSampleSize({ p12: 0.3, p21: 0.1, power: 0.8, alternative: 'less' }), 'wrong less direction');
domainError(() => mcnemarSampleSize({ p12: 0.8, p21: 0.3, power: 0.8 }), 'discordant probabilities exceed one');
domainError(() => mcnemarSampleSize({ p12: 0, p21: 0, power: 0.8 }), 'no discordant pairs');
domainError(() => mcnemarSampleSize({ p12: 0.15, p21: 0.45, power: 0.05, alpha: 0.05 }), 'target power at alpha');

console.log('Power Lab McNemar checks passed.');
