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
    throw new PowerLabError('DOMAIN_ERROR', 'attritionRate must be in [0, 1).', { attritionRate });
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

  const nr = Math.ceil(nc / (1 - attritionRate));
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