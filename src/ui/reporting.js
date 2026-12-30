/**
 * Power Lab — Stage 5 Interpretation & Reporting Helper (Draft / Gated by Stage 3)
 *
 * Hard constraints:
 * - Preserves `Implemented — Unvalidated (Stage 3 pending)` across all outputs.
 * - Keeps PL-PROP-2-01 Cohen's h primary and unpooled normal approximation distinct;
 *   never cites Wilson (1927) for power.
 * - Labels R/Python snippets as unverified reference templates until Stage 3 runs exist.
 * - Does not alter locked Stage 2 engine math in `src/engine/`.
 */

export const STATUS_BADGE = 'Implemented — Unvalidated (Stage 3 pending)';

export const WARNING_CATALOG = Object.freeze({
  'W-CLUSTER-01': {
    code: 'W-CLUSTER-01',
    severity: 'advisory',
    label: 'Advisory · Cluster adjustment',
    evaluate: ({ adjustments }) =>
      adjustments.icc > 0 || adjustments.m > 1,
    message:
      'Cluster adjustment uses a simplified equal-cluster design effect (DEFF = 1 + (m - 1) × ICC). Review assumptions and seek specialist review for unequal cluster sizes, complex hierarchies, or few clusters.',
  },
  'W-ATTRIT-01': {
    code: 'W-ATTRIT-01',
    severity: 'advisory',
    label: 'Advisory · Attrition inflation',
    evaluate: ({ adjustments }) => adjustments.r > 0,
    message:
      'Inflating the sample size for expected attrition (r) increases recruitment targets but does not remove attrition bias, informative missingness, or differential loss between arms.',
  },
  'W-PROP-01': {
    code: 'W-PROP-01',
    severity: 'advisory',
    label: 'Advisory · Proportion approximation',
    evaluate: ({ methodId, params }) =>
      methodId === 'PL-PROP-2-01' &&
      (params.p1 <= 0.05 || params.p1 >= 0.95 || params.p2 <= 0.05 || params.p2 >= 0.95),
    message:
      'Low event rates or extreme anticipated proportions can affect approximation accuracy. Inspect expected cell counts before finalizing the sample size.',
  },
  'W-ANOVA-01': {
    code: 'W-ANOVA-01',
    severity: 'advisory',
    label: 'Advisory · Omnibus ANOVA scope',
    evaluate: ({ methodId }) => methodId === 'PL-ANOVA-1W-01',
    message:
      'An omnibus one-way analysis of variance (ANOVA) F-test power calculation does not automatically power all pairwise post-hoc comparisons or multiplicity adjustments.',
  },
  'W-ALPHA-01': {
    code: 'W-ALPHA-01',
    severity: 'choice',
    label: 'Choice note · Significance level (α)',
    evaluate: ({ params }) => Number(params.alpha) !== 0.05,
    message:
      'Alpha (α) differs from the conventional 0.05 default. This is a study design choice rather than an error; pre-specify α and document the Type I error trade-off.',
  },
  'W-POWER-01': {
    code: 'W-POWER-01',
    severity: 'choice',
    label: 'Choice note · Target power (1 − β)',
    evaluate: ({ params }) => Number(params.power) >= 0.95,
    message:
      'Very high target power increases the required sample size more sharply at the margin. Weigh the additional recruitment cost against the lower risk of a Type II error.',
  },
  'W-EFFECT-01': {
    code: 'W-EFFECT-01',
    severity: 'choice',
    label: 'Choice note · Effect size justification',
    evaluate: () => true,
    message:
      'Document the evidence for the target effect size using prior studies, pilot data, or the smallest substantively meaningful difference.',
  },
});

/**
 * Evaluates active Stage 5 warnings and merges any engine-returned flags.
 */
export function evaluateWarnings({ methodId, params, adjustments, adj }) {
  const engineFlags = adj?.flags ?? adj?.warnings ?? [];
  const engineCodes = new Set(engineFlags.map((f) => f.code ?? f));

  const catalogWarnings = Object.values(WARNING_CATALOG)
    .filter((rule) => rule.evaluate({ methodId, params, adjustments, adj }))
    .map((rule) => ({
      code: rule.code,
      severity: rule.severity,
      label: rule.label,
      message: rule.message,
      source: engineCodes.has(rule.code) ? 'engine+ui' : 'ui',
    }));

  // Preserve any engine-only flags not in the UI catalog
  const extraEngineFlags = engineFlags
    .filter((f) => !WARNING_CATALOG[f.code ?? f])
    .map((f) => ({
      code: f.code ?? String(f),
      severity: 'advisory',
      label: `Advisory · ${f.code ?? f}`,
      message: f.message ?? '',
      source: 'engine',
    }));

  return [...catalogWarnings, ...extraEngineFlags];
}

/**
 * Produces a deterministic, non-chart text summary of the evaluated power curve.
 */
export function summarizePowerCurve(curve, targetPower) {
  if (!Array.isArray(curve) || curve.length === 0) {
    return 'No power curve points available.';
  }
  const minPt = curve[0];
  const maxPt = curve[curve.length - 1];
  const hit = curve.find((pt) => pt.power >= targetPower);
  const hitText = hit
    ? `smallest evaluated n meeting or exceeding ${(targetPower * 100).toFixed(0)}% target power is ${hit.n} (${(hit.power * 100).toFixed(2)}%)`
    : `none of the evaluated sample sizes reached ${(targetPower * 100).toFixed(0)}% target power`;

  return `Evaluated ${curve.length} whole-unit points from n = ${minPt.n} (${(minPt.power * 100).toFixed(2)}% power) to n = ${maxPt.n} (${(maxPt.power * 100).toFixed(2)}% power); ${hitText}.`;
}

/**
 * Builds the plain-language HTML interpretation block for the Interpretation tab.
 */
export function buildInterpretationHtml({
  methodId,
  methodLabel,
  params,
  ss,
  nTotalBase,
  adj,
  adjustments,
  prop2Details = null,
}) {
  const nRecruit = adj.nRecruit ?? adj.n_r ?? nTotalBase;
  const clusterNote = adj.clusters
    ? ` (${adj.clusters} clusters × ${adjustments.m} units/cluster = ${adj.nOperational} operational units)`
    : '';

  let body = '';
  if (methodId === 'PL-TT-IND-01') {
    body = `This plan is for an <strong>independent two-sample t-test</strong> (allocation ratio <code>k = ${params.k}</code>, ${params.alternative}) sized to detect Cohen's <code>d = ${params.d}</code> at significance level <code>α = ${params.alpha}</code> and target power <code>${(params.power * 100).toFixed(0)}%</code>. The unadjusted analyzable sample is <strong>${nTotalBase} total</strong> (${ss.n1} in Group 1 and ${ss.n2} in Group 2, assuming independent observations and equal variance). After applying the design effect (DEFF, a multiplier for clustering) and attrition rounding, the <strong>total recruitment target is ${nRecruit}</strong>${clusterNote}.`;
  } else if (methodId === 'PL-TT-PAIRED-01') {
    body = `This plan is for a <strong>paired t-test</strong> (${params.alternative}) sized to detect Cohen's <code>d = ${params.d}</code> on within-pair differences at <code>α = ${params.alpha}</code> and target power <code>${(params.power * 100).toFixed(0)}%</code>. The unadjusted analyzable sample is <strong>${nTotalBase} total pairs</strong>. After applying adjustments, the <strong>total recruitment target is ${nRecruit} pairs</strong>${clusterNote}.`;
  } else if (methodId === 'PL-ANOVA-1W-01') {
    body = `This plan is for a <strong>one-way analysis of variance (ANOVA) omnibus F-test</strong> across <strong>${params.groups} independent groups</strong> sized to detect Cohen's <code>f = ${params.f}</code> at <code>α = ${params.alpha}</code> and target power <code>${(params.power * 100).toFixed(0)}%</code>. The unadjusted analyzable sample is <strong>${nTotalBase} total</strong> (${ss.nPerGroup} per group under a common within-group variance model). After adjustments, the <strong>total recruitment target is ${nRecruit}</strong>${clusterNote}. Omnibus power does not automatically power pairwise post-hoc comparisons.`;
  } else if (methodId === 'PL-PROP-2-01') {
    const p2Text = prop2Details
      ? ` The primary effect size is <strong>Cohen's h = ${prop2Details.hVal.toFixed(4)}</strong> (primary power <strong>${(prop2Details.primaryPow * 100).toFixed(2)}%</strong>), while the separate <strong>unpooled normal approximation (z)</strong> yields <strong>${(prop2Details.unpooledPow * 100).toFixed(2)}%</strong> power at the same sample sizes.`
      : '';
    body = `This plan is for <strong>two independent proportions</strong> comparing <code>p1 = ${params.p1}</code> and <code>p2 = ${params.p2}</code> (allocation ratio <code>k = ${params.k}</code>, ${params.alternative}, no continuity correction in the primary method) at <code>α = ${params.alpha}</code> and target power <code>${(params.power * 100).toFixed(0)}%</code>. The unadjusted analyzable sample is <strong>${nTotalBase} total</strong> (${ss.n1} in Group 1 and ${ss.n2} in Group 2), with a <strong>total recruitment target of ${nRecruit}</strong>${clusterNote}.${p2Text} Wilson (1927) applies only to confidence intervals, never to power.`;
  }

  return `
    <p><strong>Quick interpretation (${methodLabel}):</strong> ${body}</p>
    <p><strong>Status:</strong> ${STATUS_BADGE}. External validation runs against pinned R <code>pwr</code> and Python <code>statsmodels</code> versions are pending GitHub execution.</p>
  `;
}

/**
 * Builds the downloadable Markdown/text report.
 */
export function buildReportText({
  methodId,
  methodLabel,
  params,
  ss,
  nTotalBase,
  adj,
  adjustments,
  curve,
  warnings,
  prop2Details = null,
}) {
  const nRecruit = adj.nRecruit ?? adj.n_r ?? nTotalBase;
  const allocation =
    methodId === 'PL-ANOVA-1W-01'
      ? `${ss.nPerGroup} per group × ${params.groups} groups`
      : methodId === 'PL-TT-PAIRED-01'
      ? `${nTotalBase} pairs total`
      : `${ss.n1} (Group 1) + ${ss.n2} (Group 2)`;

  const operational = adj.clusters
    ? `${adj.clusters} clusters × ${adjustments.m} = ${adj.nOperational}`
    : 'Not clustered (m = 1, ICC = 0)';

  const lines = [
    `# Power Lab — Methods Report (Draft)`,
    `Report-generation date: ${new Date().toISOString().slice(0, 10)}`,
    `Validation Status: ${STATUS_BADGE}`,
    `Method: ${methodId} (${methodLabel})`,
    `Inputs: ${JSON.stringify(params)}`,
    ``,
    `## Sample Size Summary (Whole Units)`,
    `- Base analyzable sample (n0, total): ${nTotalBase} (${allocation})`,
    `- Adjustments: m=${adjustments.m}, ICC=${adjustments.icc}, r=${adjustments.r}, DEFF=${adj.deff ? adj.deff.toFixed(3) : '1.000'}`,
    `- Recruitment target (total): ${nRecruit}`,
    `- Operational cluster rounding (C × m): ${operational}`,
    ``,
    `## Power Curve Summary (Non-Chart Text)`,
    `- ${summarizePowerCurve(curve, params.power)}`,
  ];

  if (methodId === 'PL-PROP-2-01' && prop2Details) {
    lines.push(
      ``,
      `## Proportion Method Distinction (PL-PROP-2-01)`,
      `- Primary: Cohen's h = ${prop2Details.hVal.toFixed(4)} (no continuity correction), power = ${(prop2Details.primaryPow * 100).toFixed(2)}%`,
      `- Alternative (kept separate): Unpooled normal approximation (z), power = ${(prop2Details.unpooledPow * 100).toFixed(2)}%`,
      `- Note: Wilson (1927) applies only to Wilson score confidence intervals, never to power calculations.`
    );
  }

  lines.push(``, `## Active Caveats & Design Choice Notes`);
  if (warnings.length === 0) {
    lines.push(`- None`);
  } else {
    warnings.forEach((w) => lines.push(`- [${w.code}] ${w.label}: ${w.message}`));
  }

  return lines.join('\n');
}

/**
 * Builds gated R/Python reference code template text.
 */
export function buildReferenceCode({ methodId, params }) {
  const targetMap = {
    'PL-TT-IND-01': { r: 'pwr::pwr.t.test / pwr::pwr.t2n.test', py: 'statsmodels.stats.power.TTestIndPower' },
    'PL-TT-PAIRED-01': { r: 'pwr::pwr.t.test(type = "paired")', py: 'statsmodels.stats.power.TTestPower' },
    'PL-ANOVA-1W-01': { r: 'pwr::pwr.anova.test', py: 'statsmodels.stats.power.FTestAnovaPower' },
    'PL-PROP-2-01': { r: 'pwr::pwr.2p.test / pwr::pwr.2p2n.test', py: 'statsmodels.stats.power.NormalIndPower' },
  };
  const targets = targetMap[methodId] ?? { r: 'pwr', py: 'statsmodels.stats.power' };

  return [
    `# UNVERIFIED REFERENCE TEMPLATE — Stage 3 validation runs not yet recorded.`,
    `# Validation Status: ${STATUS_BADGE}`,
    `# Do not treat as validated output until pinned R pwr / Python statsmodels runs are logged.`,
    `# Method: ${methodId}`,
    `# Params: ${JSON.stringify(params)}`,
    `# R reference target: ${targets.r} (pinned version TBD)`,
    `# Python reference target: ${targets.py} (pinned version TBD)`,
  ].join('\n');
}