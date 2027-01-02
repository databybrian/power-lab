/**
 * Power Lab: interpretation, reporting and executable reference code.
 *
 * - Status wording reports selected reference checks, not full validation or independent review.
 * - Method formulations and references come from ./references.js.
 * - Generated R and Python code is run in the CI verification job (tests/codegen_consistency.mjs).
 */

import { METHOD_SOURCES, referenceLines } from './references.js';

export const STATUS_BADGE = 'Implemented: selected checks passed';

export const WARNING_CATALOG = Object.freeze({
  'W-CLUSTER-01': {
    code: 'W-CLUSTER-01',
    severity: 'advisory',
    label: 'Cluster adjustment',
    evaluate: ({ adjustments }) =>
      adjustments.icc > 0 || adjustments.m > 1,
    message:
      'Cluster adjustment uses a simplified equal-cluster design effect (DEFF = 1 + (m - 1) × ICC). Clustered designs are outside the supported scope of the current methods. Do not apply a generic DEFF multiplier as a substitute for method-specific cluster allocation and small-cluster inference.',
  },
  'W-ATTRIT-01': {
    code: 'W-ATTRIT-01',
    severity: 'advisory',
    label: 'Attrition',
    evaluate: ({ adjustments }) => adjustments.r > 0,
    message:
      'Attrition is inflated separately for each group or analysis unit using one common expected rate. Differential attrition between groups, informative missingness and attrition bias are not modelled.',
  },
  'W-PROP-01': {
    code: 'W-PROP-01',
    severity: 'advisory',
    label: 'Small expected counts',
    evaluate: ({ methodId, ss }) => methodId === 'PL-PROP-2-01' && ss?.smallestExpectedCount < 5,
    message:
      'At least one group expects fewer than 5 events or non-events, so the z-test approximation may be unreliable and real power may differ from the figure shown. Plan with an exact test or ask a statistician.',
  },
  'W-MCNEMAR-01': {
    code: 'W-MCNEMAR-01',
    severity: 'advisory',
    label: 'Exact McNemar test',
    evaluate: ({ methodId }) => methodId === 'PL-PROP-PAIRED-01',
    message:
      'The conditional exact McNemar test uses only discordant pairs. Its power is discrete and the exact test may be conservative. The discordance structure (joint probabilities p12 and p21) must be justified; marginal pre/post proportions alone are insufficient.',
  },
  'W-WELCH-01': {
    code: 'W-WELCH-01',
    severity: 'advisory',
    label: 'Welch approximation',
    evaluate: ({ methodId }) => methodId === 'PL-TT-WELCH-01',
    message:
      'Welch power is approximated with a noncentral-t distribution using Welch-Satterthwaite degrees of freedom. The Welch statistic does not have an exact noncentral-t distribution under unequal variances; approximation accuracy should be reviewed for small samples and strongly unequal variances.',
  },
  'W-ANOVA-01': {
    code: 'W-ANOVA-01',
    severity: 'advisory',
    label: 'What this ANOVA result covers',
    evaluate: ({ methodId }) => methodId === 'PL-ANOVA-1W-01',
    message:
      'An omnibus one-way analysis of variance (ANOVA) F-test power calculation does not automatically power all pairwise post-hoc comparisons or multiplicity adjustments.',
  },
  'W-CHI-01': {
    code: 'W-CHI-01',
    severity: 'advisory',
    label: 'Small expected counts',
    evaluate: ({ methodId }) => methodId?.startsWith('PL-CHI-'),
    message:
      'The calculation does not check expected cell counts under the proposed alternative distribution. Small expected counts can make the large-sample chi-square approximation unreliable.',
  },
  'W-ALPHA-01': {
    code: 'W-ALPHA-01',
    severity: 'choice',
    label: 'Significance level',
    evaluate: ({ params }) => Number(params.alpha) !== 0.05,
    message:
      'Alpha (α) differs from the conventional 0.05 default. This is a study design choice rather than an error; pre-specify α and document the Type I error trade-off.',
  },
  'W-POWER-01': {
    code: 'W-POWER-01',
    severity: 'choice',
    label: 'Target power',
    evaluate: ({ params }) => Number(params.power) >= 0.95,
    message:
      'Very high target power increases the required sample size more sharply at the margin. Weigh the additional recruitment cost against the lower risk of a Type II error.',
  },
  'W-EFFECT-01': {
    code: 'W-EFFECT-01',
    severity: 'choice',
    label: 'Justify your effect size',
    evaluate: () => true,
    message:
      'Document the evidence for the target effect size using prior studies, pilot data, or the smallest substantively meaningful difference.',
  },
});

/**
 * Evaluates active Stage 5 warnings and merges any engine-returned flags.
 */
export function evaluateWarnings({ methodId, params, ss, adjustments, adj }) {
  const engineFlags = adj?.flags ?? adj?.warnings ?? [];
  const engineCodes = new Set(engineFlags.map((f) => f.code ?? f));

  const catalogWarnings = Object.values(WARNING_CATALOG)
    .filter((rule) => rule.evaluate({ methodId, params, ss, adjustments, adj }))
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
      label: 'Note',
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
}) {
  const nRecruit = adj.nRecruit ?? adj.n_r ?? nTotalBase;
  const clusterNote = adj.clusters
    ? ` (${adj.clusters} clusters × ${adjustments.m} units/cluster = ${adj.nOperational} operational units)`
    : '';

  let body = '';
  if (methodId === 'PL-TT-ONE-01') {
    const direction = params.alternative === 'greater' ? 'above the reference value' : params.alternative === 'less' ? 'below the reference value' : 'different from the reference value';
    body = `This plan is for a <strong>one-sample t-test</strong> comparing a population mean with a fixed reference value. It is sized to detect a signed standardized difference <code>d = ${params.d}</code> (${direction}) at <code>α = ${params.alpha}</code> and target power <code>${(params.power * 100).toFixed(0)}%</code>. The analyzable sample is <strong>${nTotalBase} independent observations</strong>. After attrition adjustment, the recruitment target is <strong>${nRecruit}</strong>.`;
  } else if (methodId === 'PL-PROP-PAIRED-01') {
    body = `This plan uses the <strong>conditional exact McNemar test</strong> for paired binary outcomes. It requires discordant-pair probabilities <code>p12 = ${params.p12}</code> (first condition success, second failure) and <code>p21 = ${params.p21}</code> (first condition failure, second success). Marginal pre/post proportions alone are not enough to determine power; the discordance structure is required. The exact test conditions on the number of discordant pairs, so power is discrete and may be conservative. The planned sample is <strong>${ss.nPairs} complete pairs</strong> at alpha <code>${params.alpha}</code> and target power <code>${(params.power * 100).toFixed(0)}%</code>. After attrition adjustment, the recruitment target is <strong>${nRecruit} pairs</strong>.`;
  } else if (methodId === 'PL-TT-WELCH-01') {
    body = `This plan uses a <strong>Welch independent-samples t-test</strong> with separate group standard deviations (Group 1 SD = ${params.sd1}; Group 2 SD = ${params.sd2}) and an absolute mean difference of ${params.meanDiff}. The test does not assume equal population variances. Power uses the Welch-Satterthwaite degrees of freedom with a noncentral-t approximation; this is an approximation, not an exact distribution. The initial implementation is two-sided only, with allocation ratio <code>k = ${params.k}</code>, alpha <code>${params.alpha}</code> and target power <code>${(params.power * 100).toFixed(0)}%</code>. The analyzable sample is <strong>${nTotalBase} total</strong> (${ss.n1} in Group 1 and ${ss.n2} in Group 2). After attrition adjustment, the recruitment target is <strong>${nRecruit}</strong>.`;
  } else if (methodId === 'PL-TT-IND-01') {
    body = `This plan is for an <strong>independent two-sample t-test</strong> (allocation ratio <code>k = ${params.k}</code>, ${params.alternative}) sized to detect Cohen's <code>d = ${params.d}</code> at significance level <code>α = ${params.alpha}</code> and target power <code>${(params.power * 100).toFixed(0)}%</code>. The unadjusted analyzable sample is <strong>${nTotalBase} total</strong> (${ss.n1} in Group 1 and ${ss.n2} in Group 2, assuming independent observations and equal variance). After attrition adjustment, the <strong>total recruitment target is ${nRecruit}</strong>${clusterNote}.`;
  } else if (methodId === 'PL-TT-PAIRED-01') {
    body = `This plan is for a <strong>paired t-test</strong> (${params.alternative}) sized to detect Cohen's <code>d = ${params.d}</code> on within-pair differences at <code>α = ${params.alpha}</code> and target power <code>${(params.power * 100).toFixed(0)}%</code>. The unadjusted analyzable sample is <strong>${nTotalBase} total pairs</strong>. After attrition adjustment, the <strong>recruitment target is ${nRecruit} pairs</strong>.`;
  } else if (methodId === 'PL-ANOVA-1W-01') {
    body = `This plan is for a <strong>one-way analysis of variance (ANOVA) omnibus F-test</strong> across <strong>${params.groups} independent groups</strong> sized to detect Cohen's <code>f = ${params.f}</code> at <code>α = ${params.alpha}</code> and target power <code>${(params.power * 100).toFixed(0)}%</code>. The unadjusted analyzable sample is <strong>${nTotalBase} total</strong> (${ss.nPerGroup} per group under a common within-group variance model). After attrition adjustment, the <strong>total recruitment target is ${nRecruit}</strong>${clusterNote}. Omnibus power does not automatically power pairwise post-hoc comparisons.`;
  } else if (methodId === 'PL-PROP-2-01') {
    body = `This plan compares <strong>two independent proportions</strong>, <code>p1 = ${params.p1}</code> and <code>p2 = ${params.p2}</code>, with a ${params.alternative} z-test (pooled variance, no continuity correction) at <code>α = ${params.alpha}</code>, target power <code>${(params.power * 100).toFixed(0)}%</code> and allocation ratio <code>k = ${params.k}</code>. The analyzable sample is <strong>${nTotalBase} total</strong> (${ss.n1} in Group 1 and ${ss.n2} in Group 2). The recruitment target after attrition is <strong>${nRecruit}</strong>.`;
  }

  return `
    <p><strong>Quick interpretation (${methodLabel}):</strong> ${body}</p>
    <p><strong>Method:</strong> ${METHOD_SOURCES[methodId].formulation}</p>
    <p><strong>Status:</strong> ${STATUS_BADGE}. Broader boundary and assumption review and independent statistical review remain outstanding.</p>
    <p><strong>Clustered designs:</strong> Not supported by the current method implementations. Do not use a generic design-effect multiplier as a substitute for method-specific cluster allocation, small-cluster inference or complex sampling design.</p>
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
  inputs = [],
}) {
  const nRecruit = adj.nRecruit ?? adj.n_r ?? nTotalBase;
  const allocation =
    methodId === 'PL-TT-ONE-01'
      ? `${ss.n} observations`
      : methodId === 'PL-TT-WELCH-01'
        ? `${ss.n1} + ${ss.n2} (Groups 1 + 2)`
        : methodId === 'PL-PROP-PAIRED-01'
          ? `${ss.nPairs} complete pairs`
          : methodId === 'PL-PROP-2-01'
            ? `${ss.n1} + ${ss.n2} (Groups 1 + 2)`
          : methodId === 'PL-ANOVA-1W-01'
      ? `${ss.nPerGroup} per group × ${params.groups} groups`
      : methodId === 'PL-TT-PAIRED-01'
      ? `${nTotalBase} pairs total`
      : `${ss.n1} (Group 1) + ${ss.n2} (Group 2)`;

  const recruitmentAllocation = adj.recruitmentAllocation ?? {};
  const recruitmentAllocationText = recruitmentAllocation.n1Recruit !== undefined
    ? `Group 1: ${recruitmentAllocation.n1Recruit}; Group 2: ${recruitmentAllocation.n2Recruit}`
    : recruitmentAllocation.nPerGroupRecruit !== undefined
      ? `${recruitmentAllocation.nPerGroupRecruit} per group × ${recruitmentAllocation.groups} groups`
      : recruitmentAllocation.nPairsRecruit !== undefined
        ? `${recruitmentAllocation.nPairsRecruit} complete pairs`
        : recruitmentAllocation.nRecruit !== undefined
          ? `${recruitmentAllocation.nRecruit} observations`
          : 'Not available';
  const operational = 'Not calculated; clustered designs are outside the current supported methods.';

  const lines = [
    `# Power Lab methods report (draft)`,
    `Report-generation date: ${new Date().toISOString().slice(0, 10)}`,
    `Validation status: ${STATUS_BADGE}; awaiting independent statistical review`,
    `Method: ${methodLabel}`,
    `Formulation: ${METHOD_SOURCES[methodId].formulation}`,
    ``,
    `## Inputs`,
    ...inputs.map(([label, value]) => `- ${label}: ${value}`),
    ``,
    `## Sample Size Summary (Whole Units)`,
    `- Base analyzable sample (n0, total): ${nTotalBase} (${allocation})`,
    `- Achieved power at rounded base sample: ${(ss.achievedPower * 100).toFixed(4)}% (target ${(params.power * 100).toFixed(2)}%)`,
    `- Attrition rate: r=${adjustments.r}`,
    `- Cluster adjustment: not applied; clustered designs require a separate method-specific design.`,
    `- Recruitment target (total): ${nRecruit}`,
    `- Recruitment allocation: ${recruitmentAllocationText}`,
    `- Cluster recruitment / allocation: ${operational}`,
    ``,
    `## Power Curve Summary (Non-Chart Text)`,
    `- ${summarizePowerCurve(curve, params.power)}`,
  ];

  lines.push(``, `## Notes and caveats`);
  if (warnings.length === 0) {
    lines.push(`- None`);
  } else {
    warnings.forEach((w) => lines.push(`- ${w.label}: ${w.message}`));
  }

  lines.push(``, `## References`, ...referenceLines(methodId));

  return lines.join('\n');
}

/**
 * Generates executable R and Python reference snippets for the selected method and current adjustments.
 */
function attritionReferenceCode(methodId, params, rate) {
  const factor = '(1 - ' + rate + ') * (1 - 1e-12)';
  if (methodId === 'PL-TT-ONE-01' || methodId.startsWith('PL-CHI-')) return { r: 'n_recruit <- ceiling(n / ' + factor + ')', py: 'n_recruit = math.ceil(n / ' + factor + ')' };
  if (methodId === 'PL-TT-PAIRED-01' || methodId === 'PL-PROP-PAIRED-01') return { r: 'n_pairs_recruit <- ceiling(n / ' + factor + ')\nn_recruit <- n_pairs_recruit', py: 'n_pairs_recruit = math.ceil(n / ' + factor + ')\nn_recruit = n_pairs_recruit' };
  if (methodId === 'PL-ANOVA-1W-01') return { r: 'n_per_group_recruit <- ceiling(n_per_group / ' + factor + ')\nn_recruit <- n_per_group_recruit * ' + params.groups, py: 'n_per_group_recruit = math.ceil(n_per_group / ' + factor + ')\nn_recruit = n_per_group_recruit * ' + params.groups };
  return { r: 'n1_recruit <- ceiling(n1 / ' + factor + ')\nn2_recruit <- ceiling(n2 / ' + factor + ')\nn_recruit <- n1_recruit + n2_recruit', py: 'n1_recruit = math.ceil(n1 / ' + factor + ')\nn2_recruit = math.ceil(n2 / ' + factor + ')\nn_recruit = n1_recruit + n2_recruit' };
}

export function buildReferenceCode({ methodId, params, ss, adjustments = { m: 1, icc: 0, r: 0 } }) {
  const rAlt = params.alternative === 'one-sided' ? 'greater' : 'two.sided';
  const pyAlt = params.alternative === 'one-sided' ? 'larger' : 'two-sided';
  const m = Number(adjustments.m ?? 1);
  const icc = Number(adjustments.icc ?? 0);
  const r = Number(adjustments.r ?? 0);
  const clustered = m > 1 || icc > 0;
  if (clustered) {
    return 'Clustered-design reference code is not generated for the current methods. A method-specific cluster design must define group allocation, cluster-size assumptions and small-cluster inference before code can be produced.';
  }
  const baseN = ss?.totalAnalyzable ?? (ss?.n1 != null && ss?.n2 != null ? ss.n1 + ss.n2 : ss?.nPerGroup != null ? ss.nPerGroup * params.groups : ss?.n);
  const powerTarget = Number(params.power);
  let rBody = '';
  let pyBody = '';

  if (methodId === 'PL-TT-ONE-01') {
    const d = Number(params.d), alpha = Number(params.alpha);
    const rDirection = params.alternative === 'greater' ? 'greater' : params.alternative === 'less' ? 'less' : 'two.sided';
    const pyDirection = params.alternative === 'greater' ? 'larger' : params.alternative === 'less' ? 'smaller' : 'two-sided';
    rBody = `fit <- pwr::pwr.t.test(d=${d}, sig.level=${alpha}, power=${powerTarget}, type="one.sample", alternative="${rDirection}")
n <- ceiling(fit$n)
rounded_power <- pwr::pwr.t.test(n=n, d=${d}, sig.level=${alpha}, type="one.sample", alternative="${rDirection}")$power`;
    pyBody = `from statsmodels.stats.power import TTestPower
model = TTestPower()
n_exact = model.solve_power(effect_size=${d}, nobs=None, alpha=${alpha}, power=${powerTarget}, alternative="${pyDirection}")
n = int(__import__("math").ceil(n_exact))
rounded_power = model.power(effect_size=${d}, nobs=n, alpha=${alpha}, alternative="${pyDirection}")`;
  } else if (methodId === 'PL-TT-WELCH-01') {
    const meanDiff = Number(params.meanDiff), sd1 = Number(params.sd1), sd2 = Number(params.sd2), alpha = Number(params.alpha), k = Number(params.k ?? 1);
    rBody = `stopifnot(as.character(packageVersion("powerSurvEpi")) == "0.1.5")
n1 <- 3L
repeat {
  n2 <- ceiling(${k} * n1 * (1 - 1e-12))
  rounded_power <- powerSurvEpi::powerWelchT(n1=n1, n2=n2, meanDiff=${meanDiff}, sd1=${sd1}, sd2=${sd2}, alpha=${alpha})
  if (rounded_power >= ${powerTarget}) break
  n1 <- n1 + 1L
}`;
    pyBody = `import math, scipy
assert scipy.__version__ == "1.17.0"
from scipy.stats import nct, t

def welch_power(n1, n2):
    v1 = ${sd1}**2 / n1
    v2 = ${sd2}**2 / n2
    df = (v1 + v2)**2 / (v1**2 / (n1 - 1) + v2**2 / (n2 - 1))
    ncp = ${meanDiff} / math.sqrt(v1 + v2)
    critical = t.ppf(1 - ${alpha} / 2, df)
    return nct.cdf(-critical, df, ncp) + nct.sf(critical, df, ncp)

n1 = 3
while True:
    n2 = math.ceil(${k} * n1 * (1 - 1e-12))
    rounded_power = welch_power(n1, n2)
    if rounded_power >= ${powerTarget}:
        break
    n1 += 1`;
  } else if (methodId === 'PL-PROP-PAIRED-01') {
    const p12 = Number(params.p12), p21 = Number(params.p21), alpha = Number(params.alpha), alternative = params.alternative ?? 'two-sided';
    const startPairs = ss.nPairs > 1000 ? Math.floor(ss.nPairs * 0.95) : 2;
    rBody = `stopifnot(as.character(packageVersion("Exact")) == "3.3")
n <- ${startPairs}
repeat {
  fit <- Exact::power.paired.test(p12=${p12}, p21=${p21}, N=n, alpha=${alpha}, method="CM", alternative="${alternative === 'two-sided' ? 'two.sided' : alternative}", tsmethod="square")
  rounded_power <- fit$power
  if (rounded_power >= ${powerTarget}) break
  n <- n + 1L
}`;
    if (ss.nPairs > 1000) {
      // Exact::power.paired.test is very slow at this size, so use the same sum in base R.
      rBody = `lower_critical <- function(d, tail) { c <- qbinom(tail, d, 0.5); ifelse(pbinom(c, d, 0.5) > tail, c - 1, c) }
power_at <- function(n) {
  d <- 0:n
  q <- ${p12} / (${p12} + ${p21})
  cr <- lower_critical(d, ${alternative === 'two-sided' ? `${alpha} / 2` : alpha})
  low <- pbinom(cr, d, q)
  high <- pbinom(d - cr - 1, d, q, lower.tail = FALSE)
  cp <- ifelse(cr < 0, 0, ${alternative === 'two-sided' ? 'low + high' : alternative === 'greater' ? 'high' : 'low'})
  sum(dbinom(d, n, ${p12} + ${p21}) * cp)
}
n <- ${startPairs}
while (power_at(n) < ${powerTarget}) n <- n + 1
rounded_power <- power_at(n)`;
    }
    pyBody = `import numpy as np
from scipy.stats import binom

def lower_critical(d, tail):
    c = binom.ppf(tail, d, 0.5)
    return np.where(binom.cdf(c, d, 0.5) > tail, c - 1, c)

def conditional_power(d, q):
    if "${alternative}" == "two-sided":
        c = lower_critical(d, ${alpha} / 2)
        return np.where(c < 0, 0.0, binom.cdf(c, d, q) + binom.sf(d - c - 1, d, q))
    c = lower_critical(d, ${alpha})
    if "${alternative}" == "greater":
        return np.where(c < 0, 0.0, binom.sf(d - c - 1, d, q))
    return np.where(c < 0, 0.0, binom.cdf(c, d, q))

p_disc = ${p12} + ${p21}
q = ${p12} / p_disc
n = ${startPairs}
while True:
    d = np.arange(n + 1)
    rounded_power = float(np.sum(binom.pmf(d, n, p_disc) * conditional_power(d, q)))
    if rounded_power >= ${powerTarget}:
        break
    n += 1`;
  } else if (methodId === 'PL-TT-IND-01') {
    const d = Number(params.d), alpha = Number(params.alpha), k = Number(params.k ?? 1);
    if (Math.abs(k - 1) < 1e-12) {
      rBody = `fit <- pwr::pwr.t.test(d=${d}, sig.level=${alpha}, power=${powerTarget}, type="two.sample", alternative="${rAlt}")
n1 <- ceiling(fit$n); n2 <- n1
rounded_power <- pwr::pwr.t.test(n=n1, d=${d}, sig.level=${alpha}, type="two.sample", alternative="${rAlt}")$power`;
    } else {
      rBody = `n1 <- 2L
repeat {
  n2 <- ceiling(${k} * n1 * (1 - 1e-12))
  rounded_power <- pwr::pwr.t2n.test(n1=n1, n2=n2, d=${d}, sig.level=${alpha}, alternative="${rAlt}")$power
  if (rounded_power >= ${powerTarget}) break
  n1 <- n1 + 1L
}
`;
    }
    pyBody = `from statsmodels.stats.power import TTestIndPower
model = TTestIndPower()
n1_exact = model.solve_power(effect_size=${d}, nobs1=None, alpha=${alpha}, power=${powerTarget}, ratio=${k}, alternative="${pyAlt}")
n1 = int(__import__("math").ceil(n1_exact))
n2 = int(__import__("math").ceil(${k} * n1 * (1 - 1e-12)))
rounded_power = model.power(effect_size=${d}, nobs1=n1, alpha=${alpha}, ratio=n2/n1, alternative="${pyAlt}")`;
  } else if (methodId === 'PL-TT-PAIRED-01') {
    const dz = Number(params.d), alpha = Number(params.alpha);
    rBody = `fit <- pwr::pwr.t.test(d=${dz}, sig.level=${alpha}, power=${powerTarget}, type="paired", alternative="${rAlt}")
n <- ceiling(fit$n)
rounded_power <- pwr::pwr.t.test(n=n, d=${dz}, sig.level=${alpha}, type="paired", alternative="${rAlt}")$power`;
    pyBody = `from statsmodels.stats.power import TTestPower
model = TTestPower()
n_exact = model.solve_power(effect_size=${dz}, nobs=None, alpha=${alpha}, power=${powerTarget}, alternative="${pyAlt}")
n = int(__import__("math").ceil(n_exact))
rounded_power = model.power(effect_size=${dz}, nobs=n, alpha=${alpha}, alternative="${pyAlt}")`;
  } else if (methodId === 'PL-ANOVA-1W-01') {
    const f = Number(params.f), groups = Number(params.groups), alpha = Number(params.alpha);
    rBody = `fit <- pwr::pwr.anova.test(k=${groups}, f=${f}, sig.level=${alpha}, power=${powerTarget})
n_per_group <- ceiling(fit$n)
n_total <- ${groups} * n_per_group
rounded_power <- pwr::pwr.anova.test(k=${groups}, n=n_per_group, f=${f}, sig.level=${alpha})$power`;
    pyBody = `from statsmodels.stats.power import FTestAnovaPower
model = FTestAnovaPower()
n_total_exact = model.solve_power(effect_size=${f}, nobs=None, alpha=${alpha}, power=${powerTarget}, k_groups=${groups})
n_per_group = int(__import__("math").ceil(n_total_exact / ${groups}))
n_total = ${groups} * n_per_group
rounded_power = model.power(effect_size=${f}, nobs=n_total, alpha=${alpha}, k_groups=${groups})`;
  } else if (methodId === 'PL-PROP-2-01') {
    const p1 = Number(params.p1), p2 = Number(params.p2), alpha = Number(params.alpha), k = Number(params.k ?? 1);
    const oneSided = params.alternative === 'one-sided';
    const tail = oneSided ? alpha : `${alpha} / 2`;
    rBody = `power_at <- function(n1) {
  n2 <- ceiling(${k} * n1 * (1 - 1e-12))
  pooled <- (n1 * ${p1} + n2 * ${p2}) / (n1 + n2)
  se0 <- sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2))
  se1 <- sqrt(${p1} * (1 - ${p1}) / n1 + ${p2} * (1 - ${p2}) / n2)
  delta <- abs(${p1} - ${p2})
  z <- qnorm(${tail}, lower.tail = FALSE)
  pnorm((delta - z * se0) / se1)${oneSided ? '' : ' + pnorm((-delta - z * se0) / se1)'}
}
n1 <- max(2, ceiling(2 / ${k}))
while (power_at(n1) < ${powerTarget}) n1 <- n1 + 1
n2 <- ceiling(${k} * n1 * (1 - 1e-12))
rounded_power <- power_at(n1)`;
    const pyAlternative = oneSided ? (p1 > p2 ? 'larger' : 'smaller') : 'two-sided';
    pyBody = `from statsmodels.stats.proportion import power_proportions_2indep
def power_at(n1):
    n2 = math.ceil(${k} * n1 * (1 - 1e-12))
    return float(power_proportions_2indep(${p1} - ${p2}, ${p2}, n1, ratio=n2 / n1, alpha=${alpha}, alternative="${pyAlternative}", return_results=False))
n1 = max(2, math.ceil(2 / ${k}))
while power_at(n1) < ${powerTarget}:
    n1 += 1
n2 = math.ceil(${k} * n1 * (1 - 1e-12))
rounded_power = power_at(n1)`;
  } else if (methodId.startsWith('PL-CHI-')) {
    const w = Number(params.w), alpha = Number(params.alpha), df = ss.df;
    rBody = `power_at <- function(n) pwr::pwr.chisq.test(w=${w}, N=n, df=${df}, sig.level=${alpha})$power
n <- max(2, ceiling(pwr::pwr.chisq.test(w=${w}, df=${df}, sig.level=${alpha}, power=${powerTarget})$N))
while (n > 2 && power_at(n - 1) >= ${powerTarget}) n <- n - 1
while (power_at(n) < ${powerTarget}) n <- n + 1
rounded_power <- power_at(n)`;
    pyBody = methodId === 'PL-CHI-IND-01' ? `from scipy.stats import chi2, ncx2
critical = chi2.isf(${alpha}, ${df})
def power_at(n):
    return float(ncx2.sf(critical, ${df}, n * ${w} ** 2))
n = 2
while power_at(n) < ${powerTarget}:
    n += 1
rounded_power = power_at(n)` : `from statsmodels.stats.power import GofChisquarePower
model = GofChisquarePower()
def power_at(n):
    return float(model.power(effect_size=${w}, nobs=n, alpha=${alpha}, n_bins=${df + 1}))
n = max(2, math.ceil(model.solve_power(effect_size=${w}, nobs=None, alpha=${alpha}, power=${powerTarget}, n_bins=${df + 1})))
while n > 2 and power_at(n - 1) >= ${powerTarget}:
    n -= 1
while power_at(n) < ${powerTarget}:
    n += 1
rounded_power = power_at(n)  # n_bins - 1 is the degrees of freedom`;
  } else {
    return 'No executable reference template is available for this method.';
  }

  const { r: rAdjust, py: pyAdjust } = attritionReferenceCode(methodId, params, r);
  let rHeader = '## R (pwr 1.3-0)';
  
  let rCheck = 'if (!requireNamespace("pwr", quietly=TRUE) || unname(packageDescription("pwr", fields="Version")) != "1.3-0") stop("Install pwr 1.3-0")';
  let pyHeader = '## Python (statsmodels 0.14.6)';
  let pyCheck = 'import statsmodels\nif statsmodels.__version__ != "0.14.6": raise RuntimeError("Install statsmodels 0.14.6")';
  if (methodId === 'PL-PROP-2-01') {
    rHeader = '## R (base R)';
    rCheck = '';
  }
  if (methodId === 'PL-TT-WELCH-01') {
    rHeader = '## R (powerSurvEpi 0.1.5)';
    rCheck = 'if (as.character(packageVersion("powerSurvEpi")) != "0.1.5") stop("Install powerSurvEpi 0.1.5")';
    pyHeader = '## Python (SciPy 1.17.0)';
    pyCheck = 'import scipy\nif scipy.__version__ != "1.17.0": raise RuntimeError("Install SciPy 1.17.0")';
  } else if (methodId === 'PL-PROP-PAIRED-01') {
    rHeader = ss.nPairs > 1000 ? '## R (base R)' : '## R (Exact 3.3)';
    rCheck = ss.nPairs > 1000 ? '' : 'if (as.character(packageVersion("Exact")) != "3.3") stop("Install Exact 3.3")';
    pyHeader = '## Python (SciPy 1.17.0)';
    pyCheck = 'import scipy\nif scipy.__version__ != "1.17.0": raise RuntimeError("Install SciPy 1.17.0")';
  }
  const output = `# Power Lab reference code
# Method outputs are reproduced independently; attrition is applied separately. Clustered designs are not supported.
# Power Lab displayed base analyzable N: ${baseN}; displayed achieved power: ${ss?.achievedPower}
# Allocation ratio is n2/n1 where applicable.
# ${METHOD_SOURCES[methodId].formulation.replaceAll('−', '-').replaceAll('×', 'x').replaceAll('²', '^2')}

${rHeader}
${rCheck}
${rBody}
${rAdjust}
cat("POWERLAB_RESULT|", ${baseN}, "|", rounded_power, "|", n_recruit, "|",
    if (exists("n1")) n1 else 0, "|", if (exists("n2")) n2 else 0, "|",
    if (exists("n")) n else if (exists("nPairs")) nPairs else 0, "|", if (exists("n_per_group")) n_per_group else 0, "|", if (exists("n1_recruit")) n1_recruit else 0, "|", if (exists("n2_recruit")) n2_recruit else 0, "|", if (exists("n_pairs_recruit")) n_pairs_recruit else 0, "|", if (exists("n_per_group_recruit")) n_per_group_recruit else 0, "\\n")

${pyHeader}
import math
${pyCheck}
${pyBody}
${pyAdjust}
print("POWERLAB_RESULT|" + "|".join(map(str, [${baseN}, rounded_power, n_recruit, globals().get("n1", 0), globals().get("n2", 0), globals().get("n", globals().get("nPairs", 0)), globals().get("n_per_group", 0), globals().get("n1_recruit", 0), globals().get("n2_recruit", 0), globals().get("n_pairs_recruit", 0), globals().get("n_per_group_recruit", 0)])))
`;
  return output;
}
