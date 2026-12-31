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
const base = { alpha: 0.05, power: 0.8, alternative: 'two-sided' };

// Field order: id, group, question, design, unit, use, avoid, test, inputs, assumes, limits, refs, example story, example inputs, check software
const M = [
  ['PL-TT-ONE-01', 'Means', 'Is the average different from a fixed target?', 'One group', 'participants',
    'A single group compared with a standard, target or past benchmark that you treat as fixed.', 'The benchmark is itself estimated from a sample: use a two-group method.',
    'One-sample t-test; power from the noncentral t distribution.', 'Cohen’s d: the gap from the target divided by the standard deviation.',
    'Independent observations and a roughly normal mean.', 'Does not allow for clustering or a finite population.', ['student', 'cohen'],
    'A clinic has a 30 minute waiting time standard. Waits vary with a standard deviation of about 12 minutes, and a 4 minute gap would matter, so d = 4 / 12 = 0.33.', { d: 0.33 }, 'R pwr, Python statsmodels'],
  ['PL-TT-IND-01', 'Means', 'Do two separate groups have different averages?', 'Two independent groups', 'participants',
    'Two unrelated groups with a numeric outcome and similar spread.', 'The same people are measured twice (paired), or the spreads clearly differ (Welch).',
    'Student’s t-test with pooled variance; noncentral t.', 'Cohen’s d, and the allocation ratio between groups.',
    'Independent observations, equal variances and roughly normal means.', 'Not suitable for cluster-randomised designs.', ['student', 'cohen'],
    'Trained and untrained health workers take the same test. A 5 point difference with a standard deviation of 12.5 gives d = 0.40.', { d: 0.4, k: 1 }, 'R pwr, Python statsmodels'],
  ['PL-TT-WELCH-01', 'Means', 'Do two groups differ when their spread differs?', 'Two independent groups', 'participants',
    'Two unrelated groups whose standard deviations are expected to differ.', 'Measurements are paired, or there are more than two groups.',
    'Welch’s t-test with Welch-Satterthwaite degrees of freedom; power is an approximation.', 'Difference in means, each group’s standard deviation and the allocation ratio.',
    'Independent observations and roughly normal means. Equal variances are not needed.', 'Two-sided only. Reference checks are still pending.', ['welch', 'satt'],
    'Household spending scores are expected to differ by 5 points between urban and rural groups, with standard deviations of 10 and 16.', { meanDiff: 5, sd1: 10, sd2: 16, k: 1 }, 'R powerSurvEpi, Python SciPy'],
  ['PL-TT-PAIRED-01', 'Means', 'Did the same people change?', 'Paired measurements', 'complete pairs',
    'Before and after scores for the same people, or matched pairs.', 'The two sets of people are different, or records cannot be linked.',
    'Paired t-test on the differences; noncentral t.', 'dz: the mean change divided by the standard deviation of the changes.',
    'Pairs are independent of each other and the differences are roughly normal.', 'A before and after change alone does not show that a programme caused it.', ['student', 'cohen'],
    'Knowledge scores are expected to rise 4 points after training, and individual changes have a standard deviation of 10, so dz = 0.40.', { d: 0.4 }, 'R pwr, Python statsmodels'],
  ['PL-ANOVA-1W-01', 'Means', 'Do three or more groups differ?', 'Three or more groups', 'participants',
    'Several unrelated groups and one numeric outcome.', 'You need to know which pair differs, or the same people appear in several groups.',
    'One-way fixed-effects ANOVA F-test; noncentral F.', 'Cohen’s f and the number of groups.',
    'Independent observations, similar variances, roughly normal residuals and equal group sizes.', 'Sizes the overall test only, not comparisons between pairs.', ['fisher', 'cohen'],
    'Three ways of delivering a service are compared on a satisfaction score, planning for a medium difference (f = 0.25).', { f: 0.25, groups: 3 }, 'R pwr, Python statsmodels'],
  ['PL-PROP-2-01', 'Proportions', 'Do two separate groups have different rates?', 'Two independent groups', 'participants',
    'Two unrelated groups with a yes or no outcome.', 'The same people are measured twice (McNemar), or expected counts are very small.',
    'Two-sample z-test, pooled variance, no continuity correction.', 'The expected proportion in each group and the allocation ratio.',
    'Independent observations and enough expected events and non-events in each group.', 'An approximation that can be unreliable for rare events.', ['fleiss'],
    'Uptake of a service is 40% in comparison sites and the programme hopes for 55%. This treats people as independent, not clustered by site.', { p1: 0.4, p2: 0.55, k: 1 }, 'R power.prop.test, Python statsmodels'],
  ['PL-PROP-PAIRED-01', 'Proportions', 'Did the same people’s yes or no answer change?', 'Paired measurements', 'complete pairs',
    'A yes or no outcome recorded twice on the same people or matched pairs.', 'The groups are unrelated.',
    'Conditional exact McNemar test.', 'The two discordant proportions: yes then no, and no then yes.',
    'Pairs are independent of each other.', 'Only people who change carry information. Reference checks are still pending.', ['mcnemar'],
    'Before and after counselling, 5% are expected to stop using a practice (yes then no) and 15% to start (no then yes).', { p12: 0.05, p21: 0.15 }, 'R Exact, Python SciPy'],
];

export const PROFILES = M.map(([id, group, question, design, unit, use, avoid, test, inputs, assumes, limits, refs, story, example, software]) =>
  ({ id, group, question, design, unit, use, avoid, test, inputs, assumes, limits, refs: refs.map((r) => R[r]), story, example: { ...base, ...example }, software }));

export function solveExample({ id, example }) {
  return ENGINE_REGISTRY[id].sampleSize(id === 'PL-TT-PAIRED-01' ? { ...example, dz: example.d } : example);
}

function answer(p) {
  const s = solveExample(p);
  const need = s.nPairs ? `${s.nPairs} complete pairs`
    : s.nPerGroup ? `${s.nPerGroup} participants in each group (${s.totalAnalyzable} in total)`
    : s.n2 && s.n2 === s.n1 ? `${s.n1} participants in each group (${s.totalAnalyzable} in total)`
    : s.n2 ? `${s.n1} and ${s.n2} participants (${s.totalAnalyzable} in total)`
    : `${s.n ?? s.totalAnalyzable} ${p.unit}`;
  return `With alpha 0.05, two-sided where the test has a direction, and 80% power, plan for ${need}, before any allowance for attrition.`;
}

export function renderGuide(root, names, onUse) {
  const part = (title, text) => `<div><h4>${title}</h4><p>${text}</p></div>`;
  root.innerHTML = ['Means', 'Proportions'].map((group) => `<h3 class="group-title">${group === 'Means' ? 'Comparing averages' : 'Comparing proportions'}</h3>` +
    PROFILES.filter((p) => p.group === group).map((p) => `<article class="method">
  <p class="method-q">${p.question}</p>
  <h4 class="method-name">${names[p.id]}</h4>
  <p class="chips"><span>${p.design}</span><span>${p.group === 'Means' ? 'Numeric outcome' : 'Yes or no outcome'}</span><span>Counts ${p.unit}</span></p>
  <details><summary>Read more and see an example</summary>
    <div class="profile">
      ${part('When to use it', p.use)}${part('When not to use it', p.avoid)}${part('Test', p.test)}${part('What you enter', p.inputs)}${part('Assumptions', p.assumes)}${part('What you get', `The number of ${p.unit} needed, the power after rounding, a recruitment target and a power curve.`)}${part('Limitations', p.limits)}
      <div class="example"><h4>Example (made-up figures)</h4><p>${p.story}</p><p><strong>${answer(p)}</strong></p><button type="button" class="btn-secondary use-method" data-method="${p.id}" data-example="1">Try this example</button></div>
      <div class="refs"><h4>References</h4><ul>${p.refs.map((r) => `<li>${r}</li>`).join('')}</ul><p>Reference software: ${p.software}.</p></div>
    </div>
  </details>
  <button type="button" class="btn-secondary use-method" data-method="${p.id}">Use this method</button>
</article>`).join('')).join('');
  root.querySelectorAll('.use-method').forEach((button) => button.addEventListener('click', () => {
    const profile = PROFILES.find((p) => p.id === button.dataset.method);
    onUse(profile.id, button.dataset.example ? profile.example : null);
  }));
}
