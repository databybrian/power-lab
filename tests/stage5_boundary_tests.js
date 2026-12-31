import assert from 'node:assert/strict';
import { normalCdf, normalSurvival, normalQuantile, tQuantile, fQuantileUpperTail, noncentralTCdf, noncentralFSurvival } from '../src/math/special.js';
import { ttIndSampleSize } from '../src/engine/methods/ttInd.js';
import { ttPairedSampleSize } from '../src/engine/methods/ttPaired.js';
import { anova1wSampleSize } from '../src/engine/methods/anova1w.js';
import { ttOneSampleSize } from '../src/engine/methods/ttOne.js';
import { prop2SampleSize, prop2Power } from '../src/engine/methods/prop2.js';
import { ttWelchSampleSize } from '../src/engine/methods/ttWelch.js';
import { applyAdjustments } from '../src/engine/adjustments.js';
import { PowerLabError } from '../src/engine/errors.js';

function near(actual, expected, tolerance, label) {
  assert.ok(Math.abs(actual - expected) <= tolerance, label + ': expected ' + expected + ', got ' + actual);
}
function domainError(fn, label) {
  assert.throws(fn, (error) => error instanceof PowerLabError && error.code === 'DOMAIN_ERROR', label);
}

// Standard-normal central and tail checks against SciPy 1.17.0 reference values.
near(normalCdf(0), 0.5, 1e-15, 'normal CDF at zero');
near(normalCdf(-3.090232306167813), 0.001, 2e-10, 'normal lower tail');
near(normalSurvival(6.361340902404056), 1e-10, 2e-17, 'normal upper tail');
near(normalCdf(-8), 6.22096057427174e-16, 2e-22, 'normal extreme lower tail');
near(normalQuantile(0.975), 1.959963984540054, 5e-8, 'normal quantile .975');
near(normalQuantile(1 - 1e-10), 6.36134088969742, 2e-7, 'normal quantile upper tail');

// Extreme lower-tail quantiles avoid 1 - alpha cancellation.
// F reference is the closed form for df1=2: ((df2/alpha^(2/df2)) - df2) / 2.
near(normalQuantile(1e-12), -7.034483825301131, 2e-7, 'normal extreme lower quantile');
near(tQuantile(1e-12, 10), -40.5320961786626, 2e-5, 't extreme lower quantile');
near(fQuantileUpperTail(1e-12, 2, 10), 1250.9432157547897, 2e-4, 'F extreme upper-tail quantile');

// Noncentral-t checks include df=1, where the previous +/-12 SD integration
// interval omitted about 1.65e-4 probability from the lower chi-square tail.
near(noncentralTCdf(0, 1, 1.5), 0.06680720126885809, 3e-6, 'noncentral t df=1 centre');
near(noncentralTCdf(1.5, 1, 1.5), 0.3906404113684942, 3e-6, 'noncentral t df=1 upper point');
near(noncentralTCdf(2, 2, 2), 0.4204754808637186, 3e-6, 'noncentral t df=2');
near(noncentralTCdf(1.5, 1, -1.5), 0.985259854909552, 3e-6, 'negative noncentrality direct integration');

// Noncentral-F survival checks use independently evaluated upper-tail values.
near(noncentralFSurvival(5, 1, 2, 3), 0.4494335088312933, 2e-8, 'noncentral F upper tail small df');
near(noncentralFSurvival(4, 2, 10, 20), 0.940327191812749, 2e-8, 'noncentral F upper tail moderate ncp');
near(noncentralFSurvival(3, 5, 100, 50), 0.9997172763548045, 2e-8, 'noncentral F upper tail large ncp');

// A target at or below alpha is rejected consistently by all sample-size solvers.
domainError(() => ttIndSampleSize({ d: 0.5, power: 0.05, alpha: 0.05 }), 'independent t power equals alpha');
domainError(() => ttPairedSampleSize({ dz: 0.5, power: 0.04, alpha: 0.05 }), 'paired t power below alpha');
domainError(() => anova1wSampleSize({ groups: 3, f: 0.25, power: 0.05, alpha: 0.05 }), 'ANOVA power equals alpha');
domainError(() => prop2SampleSize({ p1: 0.3, p2: 0.5, power: 0.04, alpha: 0.05 }), 'proportion power below alpha');

// One-sided unpooled proportion power preserves the declared p1 > p2 direction.
assert.ok(prop2Power({ n1: 100, n2: 100, p1: 0.3, p2: 0.5, alpha: 0.05, alternative: 'one-sided' }) > 0.8); // direction follows the inputs

// Adjustment inputs must preserve integer analysis units and strict Boolean flags.
domainError(() => applyAdjustments({ n0Analyzable: 10.5 }), 'fractional analysis units');
domainError(() => applyAdjustments({ n0Analyzable: 100, cluster: { clusterSize: 10, icc: 0.05, recruitCompleteClusters: 'yes' } }), 'non-Boolean cluster-rounding flag');

// Very large effects should return the minimum admissible allocation rather than fail root bracketing.
const minOne = ttOneSampleSize({ d: 10, alpha: 0.05, power: 0.8 });
assert.equal(minOne.n, 3);
assert.equal(minOne.minimumAtBoundary, false);
assert.ok(ttOneSampleSize({ d: 10, alpha: 0.05, power: 0.8 }).achievedPower >= 0.8);

const minPaired = ttPairedSampleSize({ dz: 10, alpha: 0.05, power: 0.8 });
assert.equal(minPaired.n, 3);
assert.equal(minPaired.minimumAtBoundary, false);

const minAnova = anova1wSampleSize({ groups: 3, f: 10, alpha: 0.05, power: 0.8 });
assert.equal(minAnova.nPerGroup, 2);
assert.equal(minAnova.minimumAtBoundary, true);

const minIndependent = ttIndSampleSize({ d: 10, alpha: 0.05, power: 0.8, k: 0.1 });
assert.equal(minIndependent.n1, 20);
assert.equal(minIndependent.n2, 2);
assert.equal(minIndependent.minimumAtBoundary, true);

const minWelch = ttWelchSampleSize({ meanDiff: 10000, sd1: 1, sd2: 1, alpha: 0.05, power: 0.8, k: 0.1 });
assert.equal(minWelch.n1, 30);
assert.equal(minWelch.n2, 3);
assert.equal(minWelch.minimumAtBoundary, true);

const minProp = prop2SampleSize({ p1: 0.001, p2: 0.999, alpha: 0.05, power: 0.8, k: 0.1 });
assert.equal(minProp.n1, 20);
assert.equal(minProp.n2, 2);
assert.equal(minProp.minimumAtBoundary, true);

console.log('Power Lab Stage 5 boundary checks passed.');
