import assert from 'node:assert/strict';
import {
  applyAdjustments,
  buildPowerCurve,
  cohensH,
  ENGINE_REGISTRY,
  PowerLabError,
  prop2ArcsinePower,
  prop2SampleSize,
  prop2UnpooledNormalPower,
} from '../src/engine/index.js';
import { ttIndPower, ttIndSampleSize } from '../src/engine/methods/ttInd.js';
import { ttPairedPower, ttPairedSampleSize } from '../src/engine/methods/ttPaired.js';
import { anova1wPower, anova1wSampleSize } from '../src/engine/methods/anova1w.js';

function assertPowerLabError(fn, expectedCode, label) {
  let caught = null;
  try {
    fn();
  } catch (err) {
    caught = err;
  }
  assert.ok(caught instanceof PowerLabError, `${label}: expected PowerLabError`);
  assert.equal(caught.code, expectedCode, `${label}: expected code ${expectedCode}`);
}

// 1. Domain & non-convergence guards (no silent NaN/0/fallbacks)
assertPowerLabError(() => ttIndPower({ n1: 1, n2: 20, d: 0.5 }), 'DOMAIN_ERROR', 'ttInd n1<2');
assertPowerLabError(() => prop2SampleSize({ p1: 0.5, p2: 0.5, power: 0.8 }), 'DOMAIN_ERROR', 'prop2 h=0');
assertPowerLabError(() => prop2UnpooledNormalPower({ n1: 20, n2: 20, p1: 0, p2: 0, alpha: 0.05 }), 'DOMAIN_ERROR', 'prop2 SE=0');
assertPowerLabError(() => applyAdjustments({ n0Analyzable: 100, attritionRate: 1 }), 'DOMAIN_ERROR', 'attrition>=1');

// 2. Rounding, achieved power >= target, and n-1 monotonicity check
const indRes = ttIndSampleSize({ d: 0.5, power: 0.8, alpha: 0.05, k: 1, alternative: 'two-sided' });
assert.ok(indRes.achievedPower >= 0.8);
assert.ok(ttIndPower({ n1: indRes.n1 - 1, n2: indRes.n2 - 1, d: 0.5, alpha: 0.05 }) < 0.8);

const pairedRes = ttPairedSampleSize({ dz: 0.5, power: 0.8, alpha: 0.05 });
assert.ok(pairedRes.achievedPower >= 0.8);

const anovaRes = anova1wSampleSize({ groups: 3, f: 0.25, power: 0.8, alpha: 0.05 });
assert.ok(anovaRes.achievedPower >= 0.8);

const propRes = prop2SampleSize({ p1: 0.3, p2: 0.5, power: 0.8, alpha: 0.05, k: 1.5 });
assert.equal(propRes.n2, Math.ceil(1.5 * propRes.n1));
assert.ok(propRes.achievedPower >= 0.8);
assert.equal(propRes.belowTargetAtN1Minus1, true);

// 3. Curve-engine parity
const ns = [20, 40, 60, 80];
const curve = buildPowerCurve({
  methodId: 'PL-TT-IND-01',
  params: { d: 0.5, alpha: 0.05, k: 1, alternative: 'two-sided' },
  sampleSizes: ns,
});
curve.forEach(({ n, power }, i) => {
  assert.equal(n, ns[i]);
  assert.equal(power, ENGINE_REGISTRY['PL-TT-IND-01'].power({ n1: n, n2: n, d: 0.5, alpha: 0.05, alternative: 'two-sided' }));
});

// 4. Locked Step 1-4 adjustment order
const adj = applyAdjustments({
  n0Analyzable: indRes.totalAnalyzable,
  cluster: { clusterSize: 20, icc: 0.05, recruitCompleteClusters: true },
  attritionRate: 0.15,
});
assert.equal(adj.step2Deff, 1 + (20 - 1) * 0.05);
assert.equal(adj.step3AttritionAdjusted, Math.ceil(adj.step2ClusterAdjusted / 0.85));
assert.equal(adj.step4OperationalParticipants, adj.step4Clusters * 20);
assert.deepEqual(adj.warnings, ['W-CLUSTER-01', 'W-ATTRIT-01']);

// 5. Explicit separation of Cohen's h vs unpooled normal approximation
assert.ok(cohensH(0.3, 0.5) > 0);
assert.notEqual(
  prop2ArcsinePower({ n1: 50, n2: 50, h: cohensH(0.3, 0.5), alpha: 0.05 }),
  prop2UnpooledNormalPower({ n1: 50, n2: 50, p1: 0.3, p2: 0.5, alpha: 0.05 })
);

console.log('Stage 3 internal engine checks passed.');