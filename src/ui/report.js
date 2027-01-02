// Report and code tab: report in agreed sections, and R / Python files with the product header.
import { buildReferenceCode } from './reporting.js';
import { METHOD_SOURCES, referenceLines } from './references.js';
import { interpretationHtml, ASSUME, LIMITS, MATCHING } from './interpret.js';
import { planningReport } from './planning.js';
import { PROFILES } from './profiles.js';

const NAME = { 'PL-TT-ONE-01': 'One-sample t-test', 'PL-TT-IND-01': 'Independent t-test', 'PL-TT-WELCH-01': 'Welch t-test', 'PL-TT-PAIRED-01': 'Paired t-test', 'PL-ANOVA-1W-01': 'One-way ANOVA', 'PL-PROP-2-01': 'Two proportions', 'PL-PROP-PAIRED-01': 'McNemar test', 'PL-CHI-IND-01': 'Chi-square test of independence', 'PL-CHI-GOF-01': 'Chi-square goodness of fit' };
const POWER = 'Finds the sample size with a published power function, rounds up, then reports the achieved power.';
const EXPLAIN = {
  'PL-TT-WELCH-01': 'Increases the sample until the Welch power function reaches the target.',
  'PL-PROP-2-01': 'Finds the sample size for the two-proportion z-test and reports power at the rounded sample.',
  'PL-PROP-PAIRED-01': 'Increases the number of pairs until the exact conditional power reaches the target.'
};
const $ = id => document.getElementById(id);

function versions(id, ss) {
  const r = { 'PL-TT-WELCH-01': 'powerSurvEpi 0.1.5', 'PL-PROP-2-01': 'stats', 'PL-PROP-PAIRED-01': ss.nPairs > 1000 ? 'base' : 'Exact 3.3' }[id] || 'pwr 1.3-0';
  const py = ['PL-TT-WELCH-01', 'PL-PROP-PAIRED-01', 'PL-CHI-IND-01'].includes(id) ? 'SciPy 1.17.0' : 'statsmodels 0.14.6';
  return `Tested versions: R 4.4.2, ${r} · Python 3.12, ${py}`;
}

function reportText(args, result) {
  const { methodId: id, params: p, ss, adj, adjustments, warnings } = args;
  const paired = id.includes('PAIRED'), chi = id.startsWith('PL-CHI-'), matched = args.matched, unit = matched ? 'matched pairs' : paired ? 'participants with complete measurements' : 'participants';
  const text = interpretationHtml(result).match(/<p>.*?<\/p>/gs).slice(0, 2).map(h => h.replace(/<[^>]+>/g, ''));
  const effect = 'p12' in p ? `discordance p12 = ${p.p12}, p21 = ${p.p21}` : 'p1' in p ? `p1 = ${p.p1} against p2 = ${p.p2}` : 'meanDiff' in p ? `a mean difference of ${p.meanDiff}` : 'f' in p ? `f = ${p.f}` : 'w' in p ? `w = ${p.w}` : `d = ${p.d}`;
  const gofAlt = id === 'PL-CHI-GOF-01' && p.effect !== 'w';
  const table = id === 'PL-CHI-IND-01' ? ` in a ${p.rows} x ${p.cols} table (degrees of freedom ${ss.df})` : id === 'PL-CHI-GOF-01' ? ` against expected proportions ${p.props} (degrees of freedom ${ss.df}; ${gofAlt ? `alternative proportions ${p.alt}` : 'the alternative distribution was not specified'})` : '';
  const alpha = id === 'PL-ANOVA-1W-01' || chi ? 'an alpha' : `a ${p.alternative === 'one-sided' ? 'one-sided' : 'two-sided'} alpha`;
  const ANALYSIS = { 'PL-TT-ONE-01': 'Compare the average with the reference value using a one-sample t-test. Report the difference with a confidence interval.',
    'PL-TT-IND-01': 'Compare the two averages using a pooled-variance t-test. Report the difference with a confidence interval.',
    'PL-TT-WELCH-01': 'Compare the two averages using Welch’s t-test. Report the difference with a confidence interval.',
    'PL-TT-PAIRED-01': 'Analyze within-pair differences using a paired t-test. Report the mean difference with a confidence interval.',
    'PL-ANOVA-1W-01': 'Test for differences between group averages using a one-way ANOVA F-test. Specify pairwise comparisons and multiplicity handling in advance; this sample is not sized for them.',
    'PL-PROP-2-01': 'Compare the proportions using a two-proportion z-test. Report the difference with a confidence interval.',
    'PL-PROP-PAIRED-01': 'Test the discordant pairs using the exact McNemar test. Report both discordant proportions.',
    'PL-CHI-IND-01': 'Cross-tabulate the two variables and test association with the Pearson chi-square test. Check expected cell counts first. Report the table and Cohen’s w.',
    'PL-CHI-GOF-01': 'Compare the observed counts with the expected proportions using the Pearson chi-square goodness-of-fit test. Check expected counts first. Report observed and expected proportions.' };
  return planningReport({ mode: 'groups', question: PROFILES.find(x => x.id === id).question,
    design: id === 'PL-CHI-IND-01' ? 'Two categorical variables' : id === 'PL-CHI-GOF-01' ? 'One categorical variable' : matched ? 'Two different people, matched one-to-one' : paired ? 'Same person measured twice' : id.includes('ONE-01') ? 'One group' : id.includes('ANOVA') ? 'Three or more independent groups' : 'Two independent groups',
    method: NAME[id], unit, result: text[0],
    sampling: ['This calculation does not include a sampling design. It assumes independent observations or pairs. Clustered sampling will usually need a larger sample.'],
    statement: `A sample of ${args.nTotalBase} ${unit} gives ${(ss.achievedPower * 100).toFixed(1)}% power to detect ${gofAlt ? `w = ${args.w.toFixed(3)}` : effect}${table} at ${alpha} of ${p.alpha}.`,
    inputs: args.inputs.map(([a, b]) => `${a}: ${b}`), approach: METHOD_SOURCES[id].formulation,
    adjustments: matched ? `- ${adjustments.r > 0 ? `Incomplete pairs ${+(adjustments.r * 100).toFixed(1)}%: recruit` : 'Recruit'} ${adj.nRecruit} matched pairs (${2 * adj.nRecruit} people).` : adjustments.r > 0 ? `- Attrition ${+(adjustments.r * 100).toFixed(1)}%: recruit ${adj.nRecruit} ${paired ? 'participants' : unit}.` : '',
    curve: '#curve-table', paired, matched, compared: !paired && !chi && !id.includes('ONE-01'), analysis: ANALYSIS[id], interpretation: text.join('\n\n'),
    limitations: [...(matched ? [MATCHING] : []), ...ASSUME[id], ...warnings.filter(w => !ASSUME[id].includes(w.message)).map(w => `${w.label}: ${w.message}`), ...LIMITS],
    references: referenceLines(id).join('\n'), software: versions(id, ss) });
}

function codeFiles(id, params, ss, adjustments, matched) {
  const code = buildReferenceCode({ methodId: id, params, ss, adjustments });
  const r = code.indexOf('\n## R '), py = code.indexOf('\n## Python ');
  if (r < 0 || py < 0) return { r: code, py: code };
  const head = `# Power Lab | Plan with evidence | An Axorient product.\n\n# Method: ${NAME[id]}\n# Reference code. It is not the code the browser runs.\n${matched ? '# Matched pairs: n and n_recruit count pairs. People to recruit = 2 x n_recruit.\n' : ''}`;
  const notes = code.slice(0, r).replace('# Power Lab reference code\n', '').trim();
  const file = part => `${head}\n${notes}\n\n${part.trim()}\n`;
  return { r: file(code.slice(r, py)), py: file(code.slice(py)) };
}

let slug = '';
export function setSlug(s) { slug = s; }
export function getSlug() { return slug; }
export function renderReport(args, result, codeParams) {
  const id = args.methodId;
  slug = NAME[id].toLowerCase().replaceAll(' ', '-');
  $('report-preview').textContent = reportText(args, result);
  const files = codeFiles(id, codeParams, args.ss, args.adjustments, args.matched);
  for (const lang of ['r', 'py']) {
    $(`code-${lang}`).textContent = files[lang];
    $(`explain-${lang}`).textContent = EXPLAIN[id] || POWER;
    $(`versions-${lang}`).textContent = versions(id, args.ss);
  }
}

const panel = $('panel-report');
panel.querySelectorAll('[data-sub]').forEach(b => b.addEventListener('click', () => {
  panel.querySelectorAll('[data-sub]').forEach(x => x.setAttribute('aria-pressed', x === b));
  panel.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== b.dataset.sub; });
}));
panel.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($(`code-${b.dataset.copy}`).textContent); b.textContent = 'Copied'; }
  catch { b.textContent = 'Copy unavailable'; }
  setTimeout(() => { b.textContent = 'Copy code'; }, 2000);
}));
panel.querySelectorAll('[data-save]').forEach(b => b.addEventListener('click', () => {
  const lang = b.dataset.save, url = URL.createObjectURL(new Blob([$(`code-${lang}`).textContent], { type: 'text/plain;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `power-lab-${slug}.${lang === 'r' ? 'R' : 'py'}` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}));
