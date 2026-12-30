import assert from 'node:assert/strict';
import { applyAttritionToAllocation } from '../src/engine/adjustments.js';
import { PowerLabError } from '../src/engine/errors.js';

const independent = applyAttritionToAllocation({
  methodId: 'PL-TT-IND-01',
  sampleSize: { n1: 80, n2: 120, totalAnalyzable: 200 },
  attritionRate: 0.15,
});
assert.deepEqual(independent.recruitmentAllocation, { n1Recruit: 95, n2Recruit: 142 });
assert.equal(independent.nRecruit, 237);

const anova = applyAttritionToAllocation({
  methodId: 'PL-ANOVA-1W-01',
  sampleSize: { nPerGroup: 53, totalAnalyzable: 159 },
  groups: 3,
  attritionRate: 0.15,
});
assert.deepEqual(anova.recruitmentAllocation, { nPerGroupRecruit: 63, groups: 3 });
assert.equal(anova.nRecruit, 189);

const paired = applyAttritionToAllocation({
  methodId: 'PL-TT-PAIRED-01',
  sampleSize: { n: 34, totalAnalyzable: 34 },
  attritionRate: 0.15,
});
assert.deepEqual(paired.recruitmentAllocation, { nPairsRecruit: 40 });
assert.equal(paired.recruitmentUnit, 'complete pairs');

const mcnemar = applyAttritionToAllocation({
  methodId: 'PL-PROP-PAIRED-01',
  sampleSize: { nPairs: 56, totalAnalyzable: 56 },
  attritionRate: 0.15,
});
assert.deepEqual(mcnemar.recruitmentAllocation, { nPairsRecruit: 66 });
assert.equal(mcnemar.nRecruit, 66);

const one = applyAttritionToAllocation({
  methodId: 'PL-TT-ONE-01',
  sampleSize: { n: 34, totalAnalyzable: 34 },
  attritionRate: 0.15,
});
assert.deepEqual(one.recruitmentAllocation, { nRecruit: 40 });

assert.throws(
  () => applyAttritionToAllocation({ methodId: 'PL-UNKNOWN', sampleSize: { totalAnalyzable: 10 }, attritionRate: 0 }),
  (error) => error instanceof PowerLabError && error.code === 'DOMAIN_ERROR',
);

console.log('Power Lab method-specific attrition allocation checks passed.');
