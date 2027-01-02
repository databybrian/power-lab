// One source for the formulation and references of each method.
// The method browser and the report both read from here. Sources: docs/statistical_methods_register.md.

const doi = (id) => `https://doi.org/${id}`;

const STUDENT = { text: 'Student (1908). The probable error of a mean. Biometrika, 6(1), 1–25.', url: doi('10.1093/biomet/6.1.1') };
const COHEN = { text: 'Cohen, J. (1988). Statistical power analysis for the behavioral sciences (2nd ed.). Lawrence Erlbaum.', url: doi('10.4324/9780203771587') };
const WELCH = { text: 'Welch, B. L. (1947). The generalization of “Student’s” problem when several different population variances are involved. Biometrika, 34(1–2), 28–35.', url: doi('10.1093/biomet/34.1-2.28') };
const SATTERTHWAITE = { text: 'Satterthwaite, F. E. (1946). An approximate distribution of estimates of variance components. Biometrics Bulletin, 2(6), 110–114, degrees of freedom.', url: doi('10.2307/3002019') };
const FISHER = { text: 'Fisher, R. A. (1925). Statistical methods for research workers. Oliver and Boyd.', url: 'https://www.yorku.ca/pclassic/Fisher/Methods/index.htm' };
const SAS_PCHI = { text: 'SAS Institute. SAS/STAT User’s Guide, PROC POWER: Pearson chi-square test for two proportions.', url: 'https://support.sas.com/documentation/cdl/en/statug/66103/HTML/default/statug_power_details65.htm' };
const MCNEMAR = { text: 'McNemar, Q. (1947). Note on the sampling error of the difference between correlated proportions or percentages. Psychometrika, 12(2), 153–157.', url: doi('10.1007/BF02295996') };

const PEARSON = { text: 'Pearson, K. (1900). On the criterion that a given system of deviations from the probable in the case of a correlated system of variables is such that it can be reasonably supposed to have arisen from random sampling. Philosophical Magazine, 50(302), 157–175.', url: doi('10.1080/14786440009463897') };

const R_PWR = { text: 'R pwr 1.3-0', url: 'https://CRAN.R-project.org/package=pwr' };
const statsmodels = (path) => ({ text: 'Python statsmodels', url: `https://statsmodels.org/${path}.html` });
const CHI_PY = statsmodels('stable/generated/statsmodels.stats.power.GofChisquarePower');
const SCIPY_NCX2 = { text: 'Python SciPy noncentral chi-square (scipy.stats.ncx2)', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ncx2.html' };
const T_ONE = statsmodels('stable/generated/statsmodels.stats.power.TTestPower.power');

export const METHOD_SOURCES = Object.freeze({
  'PL-TT-ONE-01': {
    formulation: 'One-sample t-test. Power uses the noncentral t distribution with n − 1 degrees of freedom.',
    calculation: COHEN, foundational: STUDENT, software: [R_PWR, T_ONE],
  },
  'PL-TT-IND-01': {
    formulation: 'Independent t-test with pooled variance. Power uses the noncentral t distribution with n1 + n2 − 2 degrees of freedom.',
    calculation: COHEN, foundational: STUDENT, software: [R_PWR, statsmodels('stable/generated/statsmodels.stats.power.TTestIndPower.power')],
  },
  'PL-TT-WELCH-01': {
    formulation: 'Welch unequal-variances t-test, two-sided. Power is approximated with a noncentral t distribution and Welch-Satterthwaite degrees of freedom.',
    calculation: SATTERTHWAITE, foundational: WELCH,
    software: [{ text: 'R powerSurvEpi', url: 'https://CRAN.R-project.org/package=powerSurvEpi' }, { text: 'Independent Python verification (our own script)' }],
  },
  'PL-TT-PAIRED-01': {
    formulation: 'Paired t-test on within-pair differences. Power uses the noncentral t distribution with n − 1 degrees of freedom, where n is the number of pairs.',
    calculation: COHEN, foundational: STUDENT, software: [R_PWR, T_ONE],
  },
  'PL-ANOVA-1W-01': {
    formulation: 'Balanced one-way ANOVA omnibus F-test. Power uses the noncentral F distribution with noncentrality N × f².',
    calculation: COHEN, foundational: FISHER, software: [R_PWR, statsmodels('dev/generated/statsmodels.stats.power.FTestAnovaPower.power')],
  },
  'PL-PROP-2-01': {
    formulation: 'Two-sample z-test with pooled variance under the null, separate variances under the alternative and no continuity correction.',
    calculation: SAS_PCHI, foundational: { text: 'No separate foundational reference listed.' },
    software: [{ text: 'R stats', url: 'https://search.r-project.org/CRAN/refmans/stats/html/power.prop.test.html' }, statsmodels('stable/generated/statsmodels.stats.proportion.power_proportions_2indep')],
  },
  'PL-PROP-PAIRED-01': {
    formulation: 'Conditional exact McNemar test on discordant pairs. Power is summed over the binomial distribution of the number of discordant pairs; the two-sided test uses twice the smaller tail.',
    calculation: { text: 'No published source has been identified for this exact conditional power and sample-size calculation.' },
    foundational: MCNEMAR,
    software: [{ text: 'R exact calculation', url: 'https://search.r-project.org/CRAN/refmans/Exact/html/power.paired.test.html' }, { text: 'Independent Python verification' }],
  },
  'PL-CHI-IND-01': {
    formulation: 'Pearson chi-square test of independence, large-sample. Power uses the noncentral chi-square distribution with (rows − 1) × (columns − 1) degrees of freedom and noncentrality N × w².',
    calculation: COHEN, foundational: PEARSON, software: [{ ...R_PWR, text: 'R pwr 1.3-0: pwr.chisq.test' }, SCIPY_NCX2],
  },
  'PL-CHI-GOF-01': {
    formulation: 'Pearson chi-square goodness-of-fit test, large-sample, with expected proportions fixed in advance. Power uses the noncentral chi-square distribution with categories − 1 degrees of freedom and noncentrality N × w².',
    calculation: COHEN, foundational: PEARSON, software: [R_PWR, CHI_PY],
  },
  mean: { formulation: 'Smallest n where the t confidence interval half-width, t × SD / √n, is no more than the margin of error.',
    calculation: { text: 'Penn State STAT 800, lesson 4.6.4, sample size computation.', url: 'https://online.stat.psu.edu/stat800/lesson/4/4.6/4.6.4' },
    foundational: { text: 'No separate foundational reference listed.' }, software: [{ text: 'Python SciPy' }] },
  prop: { formulation: 'Normal approximation: n = z² p(1 − p) / margin², rounded up.',
    calculation: { text: 'Penn State STAT 500, lesson 5, confidence intervals.', url: 'https://online.stat.psu.edu/stat500/Lesson05' },
    foundational: { text: 'No separate foundational reference listed.' }, software: [{ text: 'Python SciPy' }] },
  bench: { formulation: 'Two-sided normal approximation with the target variance under the null and the expected variance under the alternative.',
    calculation: { text: 'NIST/SEMATECH e-Handbook of Statistical Methods, 7.2.4.2.', url: 'https://itl.nist.gov/div898/handbook/prc/section2/prc242.htm' },
    foundational: { text: 'No separate foundational reference listed.' }, software: [{ text: 'Python SciPy' }] },
});

const HEADINGS = [['calculation', 'Calculation reference'], ['foundational', 'Foundational test reference'], ['software', 'Software verification']];

const link = ({ text, url }) => url
  ? `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`
  : text;

export function referencesHtml(methodId) {
  const sources = METHOD_SOURCES[methodId];
  return HEADINGS.map(([key, heading]) =>
    `<h5>${heading}</h5><ul>${[].concat(sources[key]).map((r) => `<li>${link(r)}</li>`).join('')}</ul>`).join('');
}

export function referenceLines(methodId) {
  const sources = METHOD_SOURCES[methodId];
  return HEADINGS.flatMap(([key, heading]) =>
    [`### ${heading}`, ...[].concat(sources[key]).map((r) => `- ${r.text}${r.url ? ` ${r.url}` : ''}`)]);
}
