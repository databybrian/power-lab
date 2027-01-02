// Interpretation tab: follows the method and values of the current calculation.
import { referencesHtml } from './references.js';

const IND = 'Observations or pairs must be independent.';
const NORMAL = 'Roughly normal data is assumed, which matters most in small samples.';
export const ASSUME = {
  'PL-TT-ONE-01': ['The reference value is treated as fixed. If it is itself an estimate, this sample may be too small.', IND, NORMAL],
  'PL-TT-IND-01': ['Equal population variances are assumed. If spreads differ a lot, consider Welch.', IND, NORMAL],
  'PL-TT-WELCH-01': ['Power is an approximation. Poor SD estimates can change the sample size considerably.', IND, NORMAL],
  'PL-TT-PAIRED-01': ['The analysis uses within-pair differences. More variable differences need more pairs.', IND, NORMAL],
  'PL-ANOVA-1W-01': ['Groups are assumed to have similar spread. Only the overall test is powered, not each pair of groups.', IND, NORMAL],
  'PL-PROP-2-01': ['A z-test approximation is used. It is less reliable for very rare or very common outcomes.', IND],
  'PL-PROP-PAIRED-01': ['Only pairs that change carry information. If fewer change than assumed, power falls.', IND]
};
const SPARSE = 'The calculation does not check expected cell counts under the proposed alternative distribution. Small expected counts can make the large-sample chi-square approximation unreliable.';
const COMMON = 'Assumes independent observations and a Pearson chi-square test using the large-sample approximation. The calculation uses the noncentral chi-square distribution. It does not account for clustering, weighting, stratification or other complex survey-design features.';
const PATTERN = 'Cohen’s w sets the noncentrality parameter. It does not describe the pattern of the departure; the table or category proportions give the effect its substantive meaning.';
ASSUME['PL-CHI-IND-01'] = [COMMON, 'Each participant is counted once, in one cell of the table.', SPARSE, PATTERN];
ASSUME['PL-CHI-GOF-01'] = [COMMON, 'Expected proportions are fixed in advance, not estimated from the same data.', SPARSE, PATTERN];
const CHECKS = [
  'Have you defined the primary outcome?',
  'Is the proposed statistical method consistent with the study design?',
  'Is the assumed effect size justified?',
  'Is the allocation ratio realistic?',
  'Have you accounted for expected attrition?',
  'Have you considered clustering, repeated measurements or other design features?',
  'Does the planned analysis match the assumptions used in the calculation?'
];
export const MATCHING = 'Matching can improve comparability on the characteristics used to form pairs, but it does not necessarily control for differences in other characteristics.';
export const LIMITS = [
  'Power does not guarantee a statistically significant result.',
  'Power does not represent the probability that a conclusion is correct.',
  'Increasing sample size does not correct selection bias, confounding or poor measurement.',
  'Attrition inflation does not eliminate attrition bias.',
  'A generic design-effect adjustment is not a substitute for a properly specified cluster-randomized trial calculation.'
];
const list = items => `<ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const num = v => v.toLocaleString('en-US');

export function interpretationHtml({ methodId, params, ss, nTotal, adj, r, matched }) {
  const unit = matched ? 'matched pairs' : methodId.includes('PAIRED') ? 'participants with complete measurements' : 'participants';
  const split = (a, b) => a === b ? ` (${num(a)} per group)` : ` (${num(a)} and ${num(b)} in the two groups)`;
  const per = ss.n1 ? split(ss.n1, ss.n2) : ss.nPerGroup ? ` (${num(ss.nPerGroup)} per group)` : '';
  const ra = adj.recruitmentAllocation;
  const target = +(params.power * 100).toFixed(1);
  const achieved = (ss.achievedPower * 100).toFixed(1);
  let result = `To detect the effect you assumed with ${target}% power, you need <b>${num(nTotal)} ${unit}</b>${per}${matched ? ` (${num(2 * nTotal)} people)` : ''} in the analysis. Because sample sizes are rounded up, achieved power is ${achieved}%.`;
  if (r > 0) result += ` Allowing for ${+(r * 100).toFixed(1)}% attrition, recruit ${num(adj.nRecruit)}${matched ? ` matched pairs (${num(2 * adj.nRecruit)} people)` : methodId.includes('PAIRED') ? ' participants' : ''}${ra?.n1Recruit ? split(ra.n1Recruit, ra.n2Recruit) : ''}.`;
  return `<h3>What the result means</h3><p>${result}</p>
    <h3>Understanding power</h3><p>Power is the chance that the study detects an effect of the assumed size, if that effect is real. ${target}% power is not ${/^(8|11|18)/.test(String(target)) ? 'an' : 'a'} ${target}% chance that your conclusion is correct. Alpha is the risk you accept of finding a difference when there is none. A smaller effect needs a larger sample.</p>
    <h3>Assumptions and why they matter</h3>${list(ASSUME[methodId])}
    <h3>Study planning checklist</h3><div class="checks">${CHECKS.map(c => `<label><input type="checkbox"> <span>${c}</span></label>`).join('')}</div>
    <h3>Limitations and further reading</h3>${list(matched ? [MATCHING, ...LIMITS] : LIMITS)}<div class="reading">${referencesHtml(methodId)}</div>`;
}
