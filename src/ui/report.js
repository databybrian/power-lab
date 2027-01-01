// Report and code tab: report in agreed sections, and R / Python files with the product header.
import { buildReferenceCode, buildReportText } from './reporting.js';
import { interpretationHtml, ASSUME, LIMITS } from './interpret.js';
import { PROFILES } from './profiles.js';

const NAME = { 'PL-TT-ONE-01': 'One-sample t-test', 'PL-TT-IND-01': 'Independent t-test', 'PL-TT-WELCH-01': 'Welch t-test', 'PL-TT-PAIRED-01': 'Paired t-test', 'PL-ANOVA-1W-01': 'One-way ANOVA', 'PL-PROP-2-01': 'Two proportions', 'PL-PROP-PAIRED-01': 'McNemar test' };
const POWER = 'Finds the sample size with a published power function, rounds up, then reports the achieved power.';
const EXPLAIN = {
  'PL-TT-WELCH-01': 'Increases the sample until the Welch power function reaches the target.',
  'PL-PROP-2-01': 'Finds the sample size for the two-proportion z-test and reports power at the rounded sample.',
  'PL-PROP-PAIRED-01': 'Increases the number of pairs until the exact conditional power reaches the target.'
};
const $ = id => document.getElementById(id);

function versions(id, ss) {
  const r = { 'PL-TT-WELCH-01': 'powerSurvEpi 0.1.5', 'PL-PROP-2-01': 'stats', 'PL-PROP-PAIRED-01': ss.nPairs > 1000 ? 'base' : 'Exact 3.3' }[id] || 'pwr 1.3-0';
  const py = ['PL-TT-WELCH-01', 'PL-PROP-PAIRED-01'].includes(id) ? 'SciPy 1.17.0' : 'statsmodels 0.14.6';
  return `Tested versions: R 4.4.2, ${r} · Python 3.12, ${py}`;
}

function reportText(args, result) {
  const id = args.methodId;
  const [head, ...parts] = buildReportText(args).split('\n## ');
  const body = title => (parts.find(p => p.startsWith(title)) || '').split('\n').slice(1).join('\n').trim();
  const refs = parts.slice(parts.findIndex(p => p.startsWith('References'))).join('\n## ').split('\n').slice(1).join('\n').trim();
  const plain = html => html.replace(/<[^>]+>/g, '');
  const interp = interpretationHtml(result).match(/<p>.*?<\/p>/gs).slice(0, 2).map(plain);
  const bullets = items => items.map(i => `- ${i}`).join('\n');
  return [head.trim(),
    '## Study and method', `Research question: ${PROFILES.find(p => p.id === id).question}`,
    '## Inputs and assumptions', body('Inputs'), bullets(ASSUME[id]),
    '## Results', body('Sample Size Summary'), body('Power Curve Summary'),
    '## Interpretation', ...interp,
    '## Limitations', bullets(LIMITS), body('Notes and caveats'),
    '## References and software', refs, versions(id, args.ss)].join('\n\n');
}

function codeFiles(id, params, ss, adjustments) {
  const code = buildReferenceCode({ methodId: id, params, ss, adjustments });
  const r = code.indexOf('\n## R '), py = code.indexOf('\n## Python ');
  if (r < 0 || py < 0) return { r: code, py: code };
  const head = `# Power Lab | Plan with evidence | An Axorient product.\n\n# Method: ${NAME[id]}\n# Reference code. It is not the code the browser runs.\n`;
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
  const files = codeFiles(id, codeParams, args.ss, args.adjustments);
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
