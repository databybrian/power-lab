import assert from 'node:assert/strict';
import { ttIndPower, ttIndSampleSize } from '../src/engine/methods/ttInd.js';
import { ttOnePower, ttOneSampleSize } from '../src/engine/methods/ttOne.js';
import { ttWelchPower, ttWelchSampleSize } from '../src/engine/methods/ttWelch.js';
import { ttPairedPower, ttPairedSampleSize } from '../src/engine/methods/ttPaired.js';
import { anova1wPower, anova1wSampleSize } from '../src/engine/methods/anova1w.js';
import { cohensH, prop2ArcsinePower, prop2SampleSize } from '../src/engine/methods/prop2.js';

const tolerance = 1e-4;
const checks = [];
function record(name, actualN, expectedN, actualPower, expectedPower) {
  assert.equal(actualN, expectedN, name + ': rounded sample size differs from statsmodels reference');
  assert.ok(Math.abs(actualPower - expectedPower) <= tolerance,
    name + ': rounded power differs from statsmodels reference; actual=' + actualPower + ', expected=' + expectedPower);
  checks.push({ name, n: actualN, power: actualPower, referencePower: expectedPower });
}

{
  const x = ttWelchSampleSize({ meanDiff: 5, sd1: 10, sd2: 15, power: 0.8, alpha: 0.05, k: 1 });
  record('WELCH balanced unequal variances', x.n1, 104, x.achievedPower, 0.803253201842842);
  assert.equal(x.n2, 104);
  assert.ok(ttWelchPower({ n1: 103, n2: 103, meanDiff: 5, sd1: 10, sd2: 15, alpha: 0.05 }) < 0.8);
}
{
  const x = ttWelchSampleSize({ meanDiff: 5, sd1: 10, sd2: 15, power: 0.8, alpha: 0.05, k: 1.5 });
  record('WELCH unequal allocation', x.n1, 80, x.achievedPower, 0.8036474882007625);
  assert.equal(x.n2, 120);
  assert.ok(ttWelchPower({ n1: 79, n2: 119, meanDiff: 5, sd1: 10, sd2: 15, alpha: 0.05 }) < 0.8);
}
{
  const x = ttOneSampleSize({ d: 0.2, power: 0.8, alpha: 0.05, alternative: 'two-sided' });
  record('TT-ONE small effect', x.n, 199, x.achievedPower, 0.8016910240370655);
  assert.ok(ttOnePower({ n: 198, d: 0.2, alpha: 0.05 }) < 0.8);
}
{
  const x = ttIndSampleSize({ d: 0.2, power: 0.8, alpha: 0.05, k: 1 });
  record('TT-IND small effect', x.n1, 394, x.achievedPower, 0.8005931284024347);
  assert.ok(ttIndPower({ n1: x.n1 - 1, n2: x.n2 - 1, d: 0.2, alpha: 0.05 }) < 0.8);
}
{
  const x = ttIndSampleSize({ d: 0.8, power: 0.9, alpha: 0.01, k: 1.5 });
  record('TT-IND unequal allocation', x.n1, 41, x.achievedPower, 0.9087081263786959);
  assert.equal(x.n2, 62);
  assert.ok(ttIndPower({ n1: 40, n2: 60, d: 0.8, alpha: 0.01 }) < 0.9);
}
{
  const x = ttPairedSampleSize({ dz: 0.3, power: 0.8, alpha: 0.05 });
  record('TT-PAIRED small effect', x.n, 90, x.achievedPower, 0.8037942968932215);
  assert.ok(ttPairedPower({ n: 89, dz: 0.3, alpha: 0.05 }) < 0.8);
}
{
  const x = ttPairedSampleSize({ dz: 0.8, power: 0.9, alpha: 0.01 });
  record('TT-PAIRED stringent alpha', x.n, 27, x.achievedPower, 0.9050517947392819);
  assert.ok(ttPairedPower({ n: 26, dz: 0.8, alpha: 0.01 }) < 0.9);
}
{
  const x = anova1wSampleSize({ groups: 2, f: 0.15, power: 0.8, alpha: 0.05 });
  record('ANOVA two groups', x.nPerGroup, 176, x.achievedPower, 0.8013794435496229);
  assert.ok(anova1wPower({ nPerGroup: 175, groups: 2, f: 0.15, alpha: 0.05 }) < 0.8);
}
{
  const x = anova1wSampleSize({ groups: 5, f: 0.4, power: 0.9, alpha: 0.01 });
  record('ANOVA five groups', x.nPerGroup, 28, x.achievedPower, 0.9102970915236535);
  assert.ok(anova1wPower({ nPerGroup: 27, groups: 5, f: 0.4, alpha: 0.01 }) < 0.9);
}
{
  const x = prop2SampleSize({ p1: 0.05, p2: 0.15, power: 0.8, alpha: 0.05, k: 1 });
  record('PROP-2 rare outcome', x.n1, 133, x.achievedPower, 0.8018668177249071);
  assert.equal(x.n2, 133);
  assert.ok(prop2ArcsinePower({ n1: 132, n2: 132, h: cohensH(0.05, 0.15), alpha: 0.05 }) < 0.8);
}
{
  const x = prop2SampleSize({ p1: 0.3, p2: 0.5, power: 0.9, alpha: 0.01, k: 2 });
  record('PROP-2 unequal allocation', x.n1, 132, x.achievedPower, 0.9005236183217438);
  assert.equal(x.n2, 264);
  assert.ok(prop2ArcsinePower({ n1: 131, n2: 262, h: cohensH(0.3, 0.5), alpha: 0.01 }) < 0.9);
}
console.log(JSON.stringify({ result: 'PASS', reference: 'statsmodels 0.14.6', tolerance, checks }, null, 2));
