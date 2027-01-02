import { ceilSafe } from './round.js';
import { PowerLabError } from './errors.js';

// Locked Step 1–4 sequence:
// Step 1: base n0 (analyzable)
// Step 2: DEFF = 1 + (m - 1) * ICC; n_c = n0 * DEFF (simplified equal-cluster approximation)
// Step 3: n_r = ceil(n_c / (1 - r))
// Step 4: C = ceil(n_r / m), operational participant target = C * m
export function applyAdjustments({
  n0Analyzable,
  cluster = null, // { clusterSize: m, icc: number, recruitCompleteClusters?: boolean }
  attritionRate = 0, // r in [0, 1)
}) {
  if (!Number.isInteger(n0Analyzable) || n0Analyzable <= 0) {
    throw new PowerLabError('DOMAIN_ERROR', 'n0Analyzable must be a positive whole number of analysis units.', { n0Analyzable });
  }
  if (typeof attritionRate !== 'number' || !Number.isFinite(attritionRate) || attritionRate < 0 || attritionRate >= 1) {
    throw new PowerLabError('DOMAIN_ERROR', 'Attrition rate must be at least 0 and below 1.', { attritionRate });
  }

  const warnings = [];
  let deff = 1;
  let nc = n0Analyzable;
  let clusterSize = null;
  let icc = null;
  let recruitCompleteClusters = false;

  if (cluster !== null) {
    clusterSize = cluster.clusterSize;
    icc = cluster.icc;
    recruitCompleteClusters = cluster.recruitCompleteClusters ?? false;
    if (typeof recruitCompleteClusters !== 'boolean') {
      throw new PowerLabError('DOMAIN_ERROR', 'recruitCompleteClusters must be a Boolean.', { recruitCompleteClusters });
    }

    if (!Number.isInteger(clusterSize) || clusterSize < 1) {
      throw new PowerLabError('DOMAIN_ERROR', 'clusterSize (m) must be an integer >= 1.', { clusterSize });
    }
    if (typeof icc !== 'number' || !Number.isFinite(icc) || icc < 0 || icc >= 1) {
      throw new PowerLabError('DOMAIN_ERROR', 'icc must be in [0, 1).', { icc });
    }

    deff = 1 + (clusterSize - 1) * icc;
    nc = n0Analyzable * deff;
    warnings.push('W-CLUSTER-01');
  }

  const nr = ceilSafe(nc / (1 - attritionRate));
  if (attritionRate > 0) {
    warnings.push('W-ATTRIT-01');
  }

  let operationalClusters = null;
  let operationalParticipants = nr;
  if (cluster !== null && recruitCompleteClusters) {
    operationalClusters = Math.ceil(nr / clusterSize);
    operationalParticipants = operationalClusters * clusterSize;
  }

  return {
    approximationLabel: cluster !== null ? 'simplified equal-cluster approximation' : 'unclustered',
    step1BaseAnalyzable: n0Analyzable,
    step2Deff: deff,
    step2ClusterAdjusted: nc,
    step3AttritionAdjusted: nr,
    step4Clusters: operationalClusters,
    step4OperationalParticipants: operationalParticipants,
    clusterSize,
    icc,
    attritionRate,
    warnings,
  };
}

// Apply a common attrition assumption to each method-specific analysis allocation.
// This preserves group balance/ratio instead of inflating only the pooled total.
export function applyAttritionToAllocation({ methodId, sampleSize, attritionRate = 0, groups = null }) {
  if (!sampleSize || !Number.isInteger(sampleSize.totalAnalyzable) || sampleSize.totalAnalyzable <= 0) {
    throw new PowerLabError('DOMAIN_ERROR', 'sampleSize must contain a positive integer totalAnalyzable value.', { sampleSize });
  }
  const base = applyAdjustments({ n0Analyzable: sampleSize.totalAnalyzable, attritionRate });
  const inflate = (n) => ceilSafe(n / (1 - attritionRate));
  let recruitmentAllocation;
  let recruitmentUnit;

  if (['PL-TT-ONE-01', 'PL-CHI-IND-01', 'PL-CHI-GOF-01'].includes(methodId)) {
    recruitmentAllocation = { nRecruit: inflate(sampleSize.n) };
    recruitmentUnit = methodId === 'PL-TT-ONE-01' ? 'observations' : 'participants';
  } else if (methodId === 'PL-TT-PAIRED-01') {
    recruitmentAllocation = { nPairsRecruit: inflate(sampleSize.n) };
    recruitmentUnit = 'complete pairs';
  } else if (methodId === 'PL-PROP-PAIRED-01') {
    recruitmentAllocation = { nPairsRecruit: inflate(sampleSize.nPairs) };
    recruitmentUnit = 'complete pairs';
  } else if (methodId === 'PL-ANOVA-1W-01') {
    if (!Number.isInteger(groups) || groups < 2) {
      throw new PowerLabError('DOMAIN_ERROR', 'groups must be an integer >= 2 for ANOVA attrition allocation.', { groups });
    }
    recruitmentAllocation = { nPerGroupRecruit: inflate(sampleSize.nPerGroup), groups };
    recruitmentUnit = 'participants';
  } else if (['PL-TT-IND-01', 'PL-TT-WELCH-01', 'PL-PROP-2-01'].includes(methodId)) {
    recruitmentAllocation = {
      n1Recruit: inflate(sampleSize.n1),
      n2Recruit: inflate(sampleSize.n2),
    };
    recruitmentUnit = 'participants';
  } else {
    throw new PowerLabError('DOMAIN_ERROR', 'No attrition allocation rule is registered for this method.', { methodId });
  }

  const nRecruit = recruitmentAllocation.nRecruit
    ?? recruitmentAllocation.nPairsRecruit
    ?? (recruitmentAllocation.nPerGroupRecruit !== undefined
      ? recruitmentAllocation.nPerGroupRecruit * recruitmentAllocation.groups
      : recruitmentAllocation.n1Recruit + recruitmentAllocation.n2Recruit);

  return {
    ...base,
    nRecruit,
    recruitmentAllocation,
    recruitmentUnit,
    step3AttritionAdjusted: nRecruit,
    step4OperationalParticipants: nRecruit,
  };
}
