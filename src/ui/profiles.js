import { ENGINE_REGISTRY } from '../engine/index.js';
import { METHOD_SOURCES, referencesHtml } from './references.js';
import { singleSampleSize } from '../engine/methods/single.js';
import { openSingle, SINGLE_NAMES } from './single.js';

const P = {
 "PL-TT-ONE-01": {
  "question": "Does the mean outcome of a single group differ from a known benchmark or target value?",
  "whenUse": "When you have one group of independent observations and want to compare its mean to a fixed reference value.",
  "whenNot": "When you are comparing two separate groups, repeated measures on the same people, or binary proportions.",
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
  "calc": "d = (5.8 − 5) / 2.0 = 0.40"
 },
 "PL-TT-IND-01": {
  "question": "Does the mean outcome differ between two independent groups with equal population variances?",
  "whenUse": "When comparing two separate groups (e.g., treatment vs. control) where the spread (standard deviation) is assumed equal (equal population variances).",
  "whenNot": "When the two groups have very different variances (use Welch t-test), when the same people are measured twice, or when comparing proportions.",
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
  "calc": "d = (4.0 − 3.6) / 0.8 = 0.50"
 },
 "PL-TT-WELCH-01": {
  "question": "Does the mean outcome differ between two independent groups that may have unequal variances?",
  "whenUse": "When comparing two separate groups where the standard deviations are expected to differ. It does not require equal population variances.",
  "whenNot": "When the same people are measured twice, when comparing three or more groups, or when comparing proportions.",
  "inputs": "Mean difference, group standard deviations, alpha, target power, allocation ratio, and alternative hypothesis. Assumes independent observations and approximate normality within groups.",
  "limitations": "Clustered designs are not supported.",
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
  "calc": "Mean difference = 90 − 70 = 20 minutes"
 },
 "PL-TT-PAIRED-01": {
  "question": "Is there a mean change between two paired measurements on the same participants or matched pairs?",
  "whenUse": "Before-and-after studies or matched-pair designs measuring a continuous outcome twice per unit.",
  "whenNot": "When the two groups consist of different, unrelated participants, or when the outcome is binary (use McNemar test).",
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
  "calc": "dz = (7.5 − 7.0) / 1.25 = 0.40"
 },
 "PL-ANOVA-1W-01": {
  "question": "Is there at least one difference in mean outcome across three or more independent groups?",
  "whenUse": "Multi-arm comparisons with three or more independent groups and a continuous outcome.",
  "whenNot": "When comparing only two groups, repeated measures on the same participants, or binary outcomes.",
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
  "calc": "The total is divided equally across the 3 groups."
 },
 "PL-PROP-2-01": {
  "question": "Do two separate groups have different rates?",
  "whenUse": "Two unrelated groups with a yes or no outcome.",
  "whenNot": "The same people are measured twice (McNemar), or expected counts are very small.",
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
  "calc": "Difference = 75% − 60% = 15 percentage points"
 },
 "PL-PROP-PAIRED-01": {
  "question": "Does the proportion of a binary outcome change between two paired measurements on the same participants?",
  "whenUse": "Before-and-after or matched-pair studies with a binary (yes/no) outcome.",
  "whenNot": "When comparing two separate, independent groups (use two proportions) or continuous outcomes.",
  "inputs": "Discordant pair proportions (or paired probabilities), alpha, target power, and alternative hypothesis. Assumes independent pairs.",
  "limitations": "Clustered designs are not supported.",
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
  "calc": "Discordant share = 0.08 + 0.20 = 0.28; net change = 0.12"
 },
 "PL-CHI-IND-01": {
  "question": "Are two categorical variables associated?",
  "whenUse": "One sample classified by two categorical variables, such as district and activity level.",
  "whenNot": "When the same people are measured twice on a binary outcome (consider McNemar), or when two different groups are compared against specified expected proportions (use goodness of fit where appropriate). For paired continuous outcomes, use the paired t-test.",
  "inputs": "The number of rows and columns, Cohen's w, alpha and target power. Assumes independent observations and a Pearson chi-square test using the large-sample approximation. The calculation uses the noncentral chi-square distribution. It does not account for clustering, weighting, stratification or other complex survey-design features.",
  "limitations": "The calculation does not check expected cell counts under the proposed alternative distribution. Small expected counts can make the large-sample chi-square approximation unreliable.",
  "design": "categories",
  "setting": "Physical activity: school survey",
  "story": "A survey records the district and the activity level (low, moderate or high) of each student.",
  "ask": "Is activity level associated with district across three districts?",
  "example": { "rows": 3, "cols": 3, "w": 0.3 },
  "shown": "3 districts by 3 activity levels; Cohen’s w 0.30",
  "unit": "Individual student",
  "note": "The test looks for any association. It does not say which cells differ.",
  "calc": "Degrees of freedom = (3 − 1) × (3 − 1) = 4"
 },
 "PL-CHI-GOF-01": {
  "question": "Does the distribution of one categorical variable differ from the expected proportions?",
  "whenUse": "One group, one categorical variable and expected proportions fixed in advance.",
  "whenNot": "When the expected proportions or model parameters are estimated from the same data, or when two variables are compared (use the test of independence).",
  "inputs": "Expected proportions (the null distribution), alternative proportions (the distribution you want to be able to detect), alpha and target power. Cohen's w measures the overall difference between them and can be entered directly as an advanced option. Assumes independent observations and a Pearson chi-square test using the large-sample approximation. The calculation uses the noncentral chi-square distribution. It does not account for clustering, weighting, stratification or other complex survey-design features.",
  "limitations": "The calculation does not check expected cell counts under the proposed alternative distribution. Small expected counts can make the large-sample chi-square approximation unreliable.",
  "design": "categories",
  "setting": "Physical activity: school survey",
  "story": "A team expects 30% of students to have low, 40% moderate and 30% high activity levels.",
  "ask": "Do activity levels differ from 30%, 40% and 30%?",
  "example": { "props": "0.3, 0.4, 0.3", "effect": "alt", "alt": "0.4, 0.4, 0.2", "categories": 3, "w": 0.258 },
  "shown": "Expected 30%, 40%, 30%; to detect 40%, 40%, 20%; Cohen’s w 0.258",
  "unit": "Individual student",
  "note": "Two studies with the same w can have different category distributions, so keep the proportions with the result.",
  "calc": "w = √(0.1²/0.3 + 0²/0.4 + 0.1²/0.3) = 0.258"
 },
 "mean": {
  "question": "What is the average value in one population, and how precisely do you need to know it?",
  "whenUse": "One group, a numeric outcome and a goal of estimating the average to a chosen margin of error.",
  "whenNot": "When you are comparing groups or testing against a target, or when the outcome is yes or no.",
  "inputs": "The expected standard deviation, the margin of error you can accept and alpha. Assumes a simple random sample and roughly normal data or a large sample.",
  "limitations": "Clustered sampling needs an ICC, entered under Sampling design. A larger sample does not correct bias or measurement error.",
  "design": "one",
  "setting": "Maternal health: antenatal care, rural health centers",
  "story": "A county health team wants to report the average dietary diversity score of pregnant women attending antenatal visits.",
  "ask": "What is the average dietary diversity score, within 0.5 food groups?",
  "example": { "sd": 2, "margin": 0.5 },
  "shown": "Expected SD 2.0; margin of error 0.5 food groups",
  "unit": "Individual pregnant woman",
  "note": "The margin of error is the half-width of the 95% confidence interval.",
  "calc": "Smallest n where t × 2.0 / √n is no more than 0.5"
 },
 "prop": {
  "question": "What percentage of one population has a characteristic, and how precisely do you need to know it?",
  "whenUse": "One group, a yes or no outcome and a goal of estimating the percentage to a chosen margin of error.",
  "whenNot": "When you are comparing groups or testing against a target, or when the outcome is numeric.",
  "inputs": "The expected proportion, the margin of error you can accept and alpha. Use 0.5 if the proportion is unknown. Assumes a simple random sample from a large population.",
  "limitations": "A normal approximation that can be unreliable near 0% or 100%. Clustered sampling needs an ICC, entered under Sampling design.",
  "design": "one",
  "setting": "Immunization: household coverage survey",
  "story": "A program team wants to report the percentage of children who completed their vaccination schedule.",
  "ask": "What percentage of children completed the schedule, within 5 percentage points?",
  "example": { "p": 0.5, "margin": 0.05 },
  "shown": "Expected proportion 0.5; margin of error 5 percentage points",
  "unit": "Individual child",
  "note": "0.5 gives the largest sample, so it is the cautious choice when no estimate exists.",
  "calc": "n = 1.96² × 0.5 × 0.5 / 0.05², rounded up"
 },
 "bench": {
  "question": "Does the proportion in one group differ from a fixed target?",
  "whenUse": "One group, a yes or no outcome and a fixed benchmark set in advance.",
  "whenNot": "When the comparison figure is itself an estimate from another sample (use two proportions).",
  "inputs": "The target proportion, the expected proportion, alpha and target power. Two-sided.",
  "limitations": "A normal approximation that can be unreliable for small samples or rare events. Clustered sampling needs an ICC, entered under Sampling design.",
  "design": "one",
  "setting": "Tuberculosis: community screening and referral",
  "story": "A screening program has a target that 50% of households would seek screening for a persistent cough. The team expects the true figure to be nearer 60%.",
  "ask": "Does the proportion of households willing to seek screening differ from the 50% target?",
  "example": { "p0": 0.5, "p1": 0.6, "power": 0.8 },
  "shown": "Target 50%; expected 60%",
  "unit": "Individual household",
  "note": "The target is treated as a fixed value, not a second sample.",
  "calc": "Difference = 60% − 50% = 10 percentage points"
 }
};
const base = { alpha: 0.05, power: 0.8, alternative: 'two-sided' };

export const PROFILES = Object.entries(P).map(([id, p]) => ({ id, ...p, single: id in SINGLE_NAMES, example: { ...(id in SINGLE_NAMES ? { alpha: 0.05 } : base), ...p.example } }));

export function solveExample({ id, example }) {
  if (id in SINGLE_NAMES) return singleSampleSize(id, example);
  return ENGINE_REGISTRY[id].sampleSize(id === 'PL-TT-PAIRED-01' ? { ...example, dz: example.d } : example);
}

function allocation(p, s) {
  if (p.design === 'paired') return `${s.nPairs ?? s.n ?? s.totalAnalyzable} complete pairs`;
  const total = s.totalAnalyzable ?? s.n;
  if (p.design === 'one' || p.design === 'categories') return `${total} participants`;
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
    const title = p.single ? SINGLE_NAMES[id] : names[id];
    items.forEach(b => b.setAttribute('aria-selected', String(b.dataset.methodId === id)));
    $('mp-title').textContent = title;
    $('mp-question').textContent = p.question;
    $('mp-when-use').textContent = p.whenUse;
    $('mp-when-not').textContent = p.whenNot;
    $('mp-method-summary').textContent = METHOD_SOURCES[id].formulation;
    const got = !p.single ? ['Achieved power', `${(s.achievedPower * 100).toFixed(1)}%`]
      : id === 'bench' ? ['Achieved power', `${(s.achieved * 100).toFixed(1)}%`]
      : ['Margin of error', id === 'prop' ? `± ${(s.achieved * 100).toFixed(2)} points` : `± ${s.achieved.toFixed(3)}`];
    const assumed = id === 'mean' || id === 'prop' ? '95% confidence, no non-response' : id === 'bench' ? 'Significance level 0.05, two-sided, 80% power, no non-response' : id.startsWith('PL-CHI-') ? 'Significance level 0.05, non-directional omnibus test, 80% power, no attrition' : 'Significance level 0.05, two-sided, 80% power, no attrition';
    const rows = [['Setting', p.setting], ['Question', p.ask], ['Inputs', p.shown], ['Assumptions', assumed],
      ['Sample needed', p.single ? `${s.n} participants` : allocation(p, s)], got, ['Sample unit', p.unit]];
    $('mp-example-summary').textContent = p.story;
    $('mp-example-facts').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('mp-inputs').textContent = p.inputs;
    $('mp-example-calc').textContent = `${p.calc}. ${p.note}`.replace('..', '.');
    $('mp-limitations').textContent = p.limitations;
    $('mp-references').innerHTML = referencesHtml(id);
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
  $('mp-try-example').addEventListener('click', () => current.single ? openSingle(current.id, current.example) : onUse(current.id, current.example));
  $('mp-use-method').addEventListener('click', () => current.single ? openSingle(current.id, null) : onUse(current.id, null));
  show(items[0].dataset.methodId);
}
