import { ENGINE_REGISTRY } from '../engine/index.js';

const R = {
  cohen: 'Cohen, J. (1988). Statistical power analysis for the behavioral sciences (2nd ed.). Lawrence Erlbaum.',
  student: 'Student (1908). The probable error of a mean. Biometrika, 6(1), 1-25.',
  welch: 'Welch, B. L. (1947). The generalization of Student’s problem when several different population variances are involved. Biometrika, 34, 28-35.',
  satt: 'Satterthwaite, F. E. (1946). An approximate distribution of estimates of variance components. Biometrics Bulletin, 2(6), 110-114.',
  fisher: 'Fisher, R. A. (1925). Statistical methods for research workers. Oliver and Boyd.',
  fleiss: 'Fleiss, J. L., Tytun, A., & Ury, H. K. (1980). A simple approximation for calculating sample sizes for comparing independent proportions. Biometrics, 36(2), 343-346.',
  mcnemar: 'McNemar, Q. (1947). Note on the sampling error of the difference between correlated proportions or percentages. Psychometrika, 12(2), 153-157.',
};
const P = {
 "PL-TT-ONE-01": {
  "question": "Does the mean outcome of a single group differ from a known benchmark or target value?",
  "whenUse": "When you have one group of independent observations and want to compare its mean to a fixed reference value.",
  "whenNot": "When you are comparing two separate groups, repeated measures on the same people, or binary proportions.",
  "methodSummary": "Non-central t-distribution for a single-sample mean test (df = n − 1).",
  "inputs": "Effect size (Cohen's d), significance level (alpha), target power, and alternative hypothesis (two-sided or one-sided). Assumes independent observations and approximately normal outcome distribution (or large enough n).",
  "limitations": "Clustered designs are not supported. Sensitive to extreme outliers in small samples.",
  "design": "one",
  "setting": "Maternal health: antenatal care, rural health centers",
  "story": "A county health team introduces a structured nutrition counseling program during antenatal visits. A follow-up assessment measures pregnant women’s dietary diversity scores.",
  "ask": "Does the average dietary diversity score among women in the program differ from the minimum program benchmark of 5 food groups?",
  "example": {
   "d": 0.4
  },
  "shown": "Benchmark 5 food groups; expected mean 5.8; SD 2.0; Cohen’s d 0.40",
  "unit": "Individual pregnant woman",
  "note": "The benchmark is treated as a fixed reference value, not a second sample.",
  "calc": "d = (5.8 − 5) / 2.0 = 0.40",
  "refs": [
   "student",
   "cohen"
  ]
 },
 "PL-TT-IND-01": {
  "question": "Does the mean outcome differ between two independent groups with equal population variances?",
  "whenUse": "When comparing two separate groups (e.g., treatment vs. control) where the spread (standard deviation) is assumed equal (equal population variances).",
  "whenNot": "When the two groups have very different variances (use Welch t-test), when the same people are measured twice, or when comparing proportions.",
  "methodSummary": "Non-central t-distribution assuming equal population variances (df = n1 + n2 − 2).",
  "inputs": "Cohen's d, alpha, target power, allocation ratio k = n2 / n1, and alternative hypothesis. Assumes independence, normality, and equal population variances.",
  "limitations": "Clustered designs are not supported. Equal-variance assumption can distort power if group spreads differ substantially.",
  "design": "two",
  "setting": "HIV care: differentiated service delivery, urban clinics",
  "story": "A study compares patient satisfaction between clients receiving standard facility-based ART services and those receiving an appointment-based fast-track service.",
  "ask": "Is there a difference in average patient satisfaction between the two service delivery models?",
  "example": {
   "d": 0.5,
   "k": 1
  },
  "shown": "Standard mean 3.6; fast-track mean 4.0; common SD 0.8; Cohen’s d 0.50; allocation 1:1",
  "unit": "Individual patient",
  "note": "The two service groups are independent, and the calculation assumes equal population variances.",
  "calc": "d = (4.0 − 3.6) / 0.8 = 0.50",
  "refs": [
   "student",
   "cohen"
  ]
 },
 "PL-TT-WELCH-01": {
  "question": "Does the mean outcome differ between two independent groups that may have unequal variances?",
  "whenUse": "When comparing two separate groups where the standard deviations are expected to differ. It does not require equal population variances.",
  "whenNot": "When the same people are measured twice, when comparing three or more groups, or when comparing proportions.",
  "methodSummary": "Welch's unequal-variances t-test using Satterthwaite degrees of freedom.",
  "inputs": "Mean difference, group standard deviations, alpha, target power, allocation ratio, and alternative hypothesis. Assumes independent observations and approximate normality within groups.",
  "limitations": "Clustered designs are not supported. Independent reference checks for Welch are currently pending.",
  "design": "two",
  "setting": "Emergency care: referral hospitals and smaller facilities",
  "story": "Researchers compare the time taken to start treatment for emergency patients at large referral hospitals and smaller county hospitals. Patient volumes and waiting-time variability differ considerably.",
  "ask": "Is the average time to treatment different between the two facility categories, without assuming equal variability?",
  "example": {
   "meanDiff": 20,
   "sd1": 60,
   "sd2": 30,
   "k": 1
  },
  "shown": "Referral mean 90 minutes, SD 60; smaller hospital mean 70 minutes, SD 30; allocation 1:1",
  "unit": "Individual emergency patient",
  "note": "The two groups are independent, but their variability is not assumed to be equal.",
  "calc": "Mean difference = 90 − 70 = 20 minutes",
  "refs": [
   "welch",
   "satt"
  ]
 },
 "PL-TT-PAIRED-01": {
  "question": "Is there a mean change between two paired measurements on the same participants or matched pairs?",
  "whenUse": "Before-and-after studies or matched-pair designs measuring a continuous outcome twice per unit.",
  "whenNot": "When the two groups consist of different, unrelated participants, or when the outcome is binary (use McNemar test).",
  "methodSummary": "Non-central t-distribution on the within-pair differences (df = n − 1).",
  "inputs": "Paired Cohen's d / dz, alpha, target power, and alternative hypothesis. Assumes independent pairs and approximately normal differences.",
  "limitations": "Clustered designs are not supported. Sensitive to strongly skewed difference scores in small samples.",
  "design": "paired",
  "setting": "Diabetes prevention: community outreach program",
  "story": "Adults in a community-based lifestyle intervention complete a clinical risk assessment before and after a 12-week program, including fasting blood glucose.",
  "ask": "Does average fasting blood glucose change after taking part in the program?",
  "example": {
   "d": 0.4
  },
  "shown": "Mean 7.5 mmol/L before, 7.0 after; SD of within-person changes 1.25; dz 0.40",
  "unit": "Complete participant pair",
  "note": "The same participant is measured before and after. The SD is for individual changes, not separate baseline and follow-up SDs.",
  "calc": "dz = (7.5 − 7.0) / 1.25 = 0.40",
  "refs": [
   "student",
   "cohen"
  ]
 },
 "PL-ANOVA-1W-01": {
  "question": "Is there at least one difference in mean outcome across three or more independent groups?",
  "whenUse": "Multi-arm comparisons with three or more independent groups and a continuous outcome.",
  "whenNot": "When comparing only two groups, repeated measures on the same participants, or binary outcomes.",
  "methodSummary": "Non-central F-distribution for an omnibus one-way ANOVA test.",
  "inputs": "Cohen's f, number of groups, alpha, and target power. Assumes independent observations, normality, and equal variances across groups.",
  "limitations": "Clustered designs are not supported. Covers the omnibus F-test only; balanced groups in the current version.",
  "design": "three",
  "setting": "Child nutrition: primary health care and community programs",
  "story": "A nutrition program compares group counseling at health facilities, home-based counseling and community cooking demonstrations. Caregiver nutrition knowledge is assessed afterward.",
  "ask": "Is there an overall difference in average caregiver nutrition knowledge across the three approaches?",
  "example": {
   "f": 0.25,
   "groups": 3
  },
  "shown": "3 approaches; Cohen’s f 0.25; allocation 1:1:1",
  "unit": "Individual caregiver",
  "note": "This tests for an overall difference across the three approaches, not pairwise differences.",
  "calc": "The total is divided equally across the 3 groups.",
  "refs": [
   "fisher",
   "cohen"
  ]
 },
 "PL-PROP-2-01": {
  "question": "Do two separate groups have different rates?",
  "whenUse": "Two unrelated groups with a yes or no outcome.",
  "whenNot": "The same people are measured twice (McNemar), or expected counts are very small.",
  "methodSummary": "Two-sample z-test, pooled variance, no continuity correction.",
  "inputs": "The expected proportion in each group and the allocation ratio. Assumes independent observations and enough expected events and non-events in each group.",
  "limitations": "An approximation that can be unreliable for rare events. Clustered designs are not supported.",
  "design": "two",
  "setting": "Immunization: outreach and routine services",
  "story": "A study compares completion of the recommended childhood vaccination schedule in communities receiving routine services and communities with additional mobile outreach sessions.",
  "ask": "Does the proportion of children completing their vaccination schedule differ between the two approaches?",
  "example": {
   "p1": 0.6,
   "p2": 0.75,
   "k": 1
  },
  "shown": "Routine completion 60%; mobile outreach 75%; allocation 1:1",
  "unit": "Individual child",
  "note": "Each child belongs to one independent program group.",
  "calc": "Difference = 75% − 60% = 15 percentage points",
  "refs": [
   "fleiss"
  ]
 },
 "PL-PROP-PAIRED-01": {
  "question": "Does the proportion of a binary outcome change between two paired measurements on the same participants?",
  "whenUse": "Before-and-after or matched-pair studies with a binary (yes/no) outcome.",
  "whenNot": "When comparing two separate, independent groups (use two proportions) or continuous outcomes.",
  "methodSummary": "Paired binary test focusing on discordant pairs (McNemar test).",
  "inputs": "Discordant pair proportions (or paired probabilities), alpha, target power, and alternative hypothesis. Assumes independent pairs.",
  "limitations": "Clustered designs are not supported. Independent reference checks for McNemar are currently pending.",
  "design": "paired",
  "setting": "Tuberculosis: community screening and referral",
  "story": "Households are surveyed before and after a community TB awareness and screening campaign on whether they would seek screening when a member has a persistent cough.",
  "ask": "Does the proportion of households willing to seek screening change after the program?",
  "example": {
   "p12": 0.08,
   "p21": 0.2
  },
  "shown": "Yes to no (p12) 0.08; no to yes (p21) 0.20",
  "unit": "Complete household pair",
  "note": "The two proportions are households changing in opposite directions. Only these discordant pairs carry information.",
  "calc": "Discordant share = 0.08 + 0.20 = 0.28; net change = 0.12",
  "refs": [
   "mcnemar"
  ]
 }
};
const base = { alpha: 0.05, power: 0.8, alternative: 'two-sided' };

export const PROFILES = Object.entries(P).map(([id, p]) => ({ id, ...p, refs: p.refs.map(r => R[r]), example: { ...base, ...p.example } }));

export function solveExample({ id, example }) {
  return ENGINE_REGISTRY[id].sampleSize(id === 'PL-TT-PAIRED-01' ? { ...example, dz: example.d } : example);
}

function allocation(p, s) {
  if (p.design === 'paired') return `${s.nPairs ?? s.n ?? s.totalAnalyzable} complete pairs`;
  const total = s.totalAnalyzable ?? s.n;
  if (p.design === 'one') return `${total} participants`;
  if (p.design === 'three') return `${total / p.example.groups} participants in each of ${p.example.groups} groups (${total} in total)`;
  return `${s.nPerGroup ?? s.n1} and ${s.nPerGroup ?? s.n2} participants (${total} in total)`;
}

export function renderBrowser(names, onUse) {
  const $ = id => document.getElementById(id);
  const layout = $('method-browser');
  const items = [...layout.querySelectorAll('.method-item-btn')];
  const phone = () => window.matchMedia('(max-width: 768px)').matches;
  let current;
  function show(id) {
    const p = current = PROFILES.find(x => x.id === id);
    const s = solveExample(p);
    items.forEach(b => b.setAttribute('aria-selected', String(b.dataset.methodId === id)));
    $('mp-title').textContent = names[id];
    $('mp-question').textContent = p.question;
    $('mp-when-use').textContent = p.whenUse;
    $('mp-when-not').textContent = p.whenNot;
    $('mp-method-summary').textContent = p.methodSummary;
    const rows = [['Setting', p.setting], ['Question', p.ask], ['Inputs', p.shown],
      ['Assumptions', 'Significance level 0.05, two-sided, 80% power, no attrition'],
      ['Sample needed', allocation(p, s)], ['Achieved power', `${(s.achievedPower * 100).toFixed(1)}%`], ['Sample unit', p.unit]];
    $('mp-example-summary').textContent = p.story;
    $('mp-example-facts').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('mp-inputs').textContent = p.inputs;
    $('mp-example-calc').textContent = `${p.calc}. ${p.note}`.replace('..', '.');
    $('mp-limitations').textContent = p.limitations;
    $('mp-references').innerHTML = `<ul>${p.refs.map(r => `<li>${r}</li>`).join('')}</ul>`;
    layout.querySelectorAll('details').forEach(d => { d.open = false; });
  }
  items.forEach(b => b.addEventListener('click', () => {
    show(b.dataset.methodId);
    if (phone()) { layout.dataset.mobileView = 'detail'; layout.scrollIntoView(); }
  }));
  $('mobile-back-to-methods').addEventListener('click', () => { layout.dataset.mobileView = 'list'; layout.scrollIntoView(); });
  document.querySelectorAll('.design-chip').forEach(chip => chip.addEventListener('click', () => {
    const want = chip.dataset.designFilter;
    document.querySelectorAll('.design-chip').forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    items.forEach(b => { b.parentElement.hidden = want !== 'all' && PROFILES.find(p => p.id === b.dataset.methodId).design !== want; });
    layout.querySelectorAll('[data-group-wrap]').forEach(g => { g.hidden = !g.querySelector('li:not([hidden])'); });
    layout.dataset.mobileView = 'list';
    const first = items.find(b => !b.parentElement.hidden);
    if (want !== 'all' && first) show(first.dataset.methodId);
  }));
  $('mp-try-example').addEventListener('click', () => onUse(current.id, current.example));
  $('mp-use-method').addEventListener('click', () => onUse(current.id, null));
  show(items[0].dataset.methodId);
}
