import { applyAdjustments } from './adjustments.js';
import { PowerLabError } from './errors.js';
import { anova1wPower, anova1wSampleSize } from './methods/anova1w.js';
import {
  cohensH,
  prop2ArcsinePower,
  prop2SampleSize,
  prop2UnpooledNormalPower,
} from './methods/prop2.js';
import { ttIndPower, ttIndSampleSize } from './methods/ttInd.js';
import { ttPairedPower, ttPairedSampleSize } from './methods/ttPaired.js';

export const ENGINE_REGISTRY = Object.freeze({
  'PL-TT-IND-01': { power: ttIndPower, sampleSize: ttIndSampleSize },
  'PL-TT-PAIRED-01': { power: ttPairedPower, sampleSize: ttPairedSampleSize },
  'PL-ANOVA-1W-01': { power: anova1wPower, sampleSize: anova1wSampleSize },
  'PL-PROP-2-01': { power: prop2ArcsinePower, sampleSize: prop2SampleSize },
});

export function buildPowerCurve({ methodId, params, sampleSizes }) {
  const entry = ENGINE_REGISTRY[methodId];
  if (!entry) {
    throw new PowerLabError('DOMAIN_ERROR', `Unknown methodId: ${methodId}`, { methodId });
  }
  if (!Array.isArray(sampleSizes) || sampleSizes.length === 0) {
    throw new PowerLabError('DOMAIN_ERROR', 'sampleSizes must be a non-empty array.', { sampleSizes });
  }

  return sampleSizes.map((n) => {
    const callParams =
      methodId === 'PL-TT-IND-01'
        ? { ...params, n1: n, n2: Math.max(2, Math.ceil((params.k ?? 1) * n)) }
        : methodId === 'PL-PROP-2-01'
        ? { ...params, n1: n, n2: Math.max(1, Math.ceil((params.k ?? 1) * n)) }
        : methodId === 'PL-ANOVA-1W-01'
        ? { ...params, nPerGroup: n }
        : { ...params, n };

    return { n, power: entry.power(callParams) };
  });
}

export {
  applyAdjustments,
  cohensH,
  PowerLabError,
  prop2ArcsinePower,
  prop2SampleSize,
  prop2UnpooledNormalPower,
};
