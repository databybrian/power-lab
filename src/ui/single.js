// "One group" mode of the Calculator. Writes its own results, interpretation, report and code.
import { singleSampleSize, singleFixed } from '../engine/methods/single.js';
import { setSlug } from './report.js';

const COMMON = { alpha: ['Alpha', 0.05, 'Choice. 0.05 gives 95% confidence.'], r: ['Non-response', 0, 'Evidence. Share you expect not to respond, from 0 to less than 1.'] };
const M = {
  mean: { name: 'Estimate an average', slug: 'estimate-average', fields: { sd: ['Standard deviation', 2, 'Evidence. Expected spread, from prior studies or a pilot.'], margin: ['Margin of error', 0.5, 'Choice. Half-width of the confidence interval, in the units measured.'] },
    formula: 'Smallest n where t × SD / √n is no more than the margin of error.', assume: ['Roughly normal data, or a large sample.', 'The standard deviation entered is close to the true value.'],
    ref: 'Penn State STAT 800, lesson 4.6.4, sample size computation. https://online.stat.psu.edu/stat800/lesson/4/4.6/4.6.4' },
  prop: { name: 'Estimate a percentage', slug: 'estimate-percentage', fields: { p: ['Expected proportion', 0.5, 'Evidence. Use 0.5 if unknown; it gives the largest sample.'], margin: ['Margin of error', 0.05, 'Choice. 0.05 means plus or minus 5 percentage points.'] },
    formula: 'n = z² p(1 − p) / margin², rounded up.', assume: ['Normal approximation: np and n(1 − p) should both be greater than 5.'],
    ref: 'Penn State STAT 500, lesson 5, confidence intervals. https://online.stat.psu.edu/stat500/Lesson05' },
  bench: { name: 'One proportion against a target', slug: 'proportion-against-target', fields: { p0: ['Target proportion', 0.5, 'Choice. The benchmark, from 0 to 1.'], p1: ['Expected proportion', 0.6, 'Evidence. What you expect to find.'], power: ['Target power', 0.8, 'Choice. Chance of detecting the difference if it is real.'] },
    formula: 'Two-sided normal approximation with variance p0(1 − p0) under the target and p1(1 − p1) under the expected value.', assume: ['Normal approximation: less reliable for small samples or proportions near 0 or 1.', 'The target is a fixed value, not an estimate.'],
    ref: 'NIST/SEMATECH e-Handbook of Statistical Methods, 7.2.4.2. https://itl.nist.gov/div898/handbook/prc/section2/prc242.htm' }
};
const SAMPLING = 'Assumes a simple random sample from a large population. With clustered sampling, such as students sampled through schools, you will usually need more.';
const STATUS = 'Selected checks passed. Not reviewed by a statistician.';
const $ = id => document.getElementById(id);
const num = v => v.toLocaleString('en-US');
const pct = v => (v * 100).toFixed(1) + '%';
const values = Object.fromEntries(Object.entries(M).map(([id, m]) => [id, Object.fromEntries(Object.entries({ ...m.fields, ...COMMON }).map(([k, f]) => [k, f[1]]))]));
let id = 'mean';

function code(x) {
  const head = `# Power Lab | Plan with evidence | An Axorient product.\n\n# Method: ${M[id].name}\n# Reference code. It is not the code the browser runs.\n`;
  const R = {
    mean: `n <- 2\nwhile (qt(1 - ${x.alpha}/2, n - 1) * ${x.sd} / sqrt(n) > ${x.margin}) n <- n + 1\nprint(n)`,
    prop: `n <- max(2, ceiling(qnorm(1 - ${x.alpha}/2)^2 * ${x.p} * (1 - ${x.p}) / ${x.margin}^2))\nprint(n)`,
    bench: `power_at <- function(n) {\n  a <- qnorm(1 - ${x.alpha}/2) * sqrt(${x.p0} * (1 - ${x.p0}))\n  d <- (${x.p1} - ${x.p0}) * sqrt(n)\n  q <- sqrt(${x.p1} * (1 - ${x.p1}))\n  pnorm((d - a) / q) + pnorm((-d - a) / q)\n}\nn <- 2\nwhile (power_at(n) < ${x.power}) n <- n + 1\nprint(c(n, power_at(n)))`
  }[id];
  const py = {
    mean: `from math import sqrt\nfrom scipy.stats import t\n\nn = 2\nwhile t.ppf(1 - ${x.alpha}/2, n - 1) * ${x.sd} / sqrt(n) > ${x.margin}:\n    n += 1\nprint("RESULT", n)`,
    prop: `from math import ceil\nfrom scipy.stats import norm\n\nn = max(2, ceil(norm.ppf(1 - ${x.alpha}/2)**2 * ${x.p} * (1 - ${x.p}) / ${x.margin}**2))\nprint("RESULT", n)`,
    bench: `from math import sqrt\nfrom scipy.stats import norm\n\ndef power_at(n):\n    a = norm.ppf(1 - ${x.alpha}/2) * sqrt(${x.p0} * (1 - ${x.p0}))\n    d = (${x.p1} - ${x.p0}) * sqrt(n)\n    q = sqrt(${x.p1} * (1 - ${x.p1}))\n    return norm.cdf((d - a) / q) + norm.cdf((-d - a) / q)\n\nn = 2\nwhile power_at(n) < ${x.power}:\n    n += 1\nprint("RESULT", n)`
  }[id];
  return { r: `${head}\n${R}\n`, py: `${head}\n${py}\n` };
}

function render() {
  const x = values[id], m = M[id], out = $('single-out');
  try {
    if (Object.values(x).some(Number.isNaN)) throw new Error('Fill in every input with a number.');
    if (!(x.r >= 0 && x.r < 1)) throw new Error('Enter non-response as a decimal below 1, for example 0.10.');
    const res = singleSampleSize(id, x), recruit = Math.ceil(res.n / (1 - x.r) - 1e-9);
    const got = id === 'bench' ? ['Achieved power', pct(res.achieved)] : ['Margin of error', id === 'prop' ? '± ' + (res.achieved * 100).toFixed(2) + ' points' : '± ' + res.achieved.toFixed(4)];
    const cards = [['Participants needed', num(res.n)], got, ['Number to approach', num(recruit)]];
    const warn = (id === 'prop' && Math.min(res.n * x.p, res.n * (1 - x.p)) <= 5) || (id === 'bench' && Math.min(res.n * x.p0, res.n * (1 - x.p0)) <= 5) ? 'Expected counts are 5 or fewer, so the normal approximation is unreliable here.' : '';
    let known = '';
    const n = $('single-n').value;
    if (n) {
      const f = singleFixed(id, x, Number(n));
      known = id === 'bench' ? `Power with this sample: ${pct(f.power)}. Smallest effect detectable at your target power: ${f.detectable === null ? 'not reachable' : 'a proportion of ' + f.detectable.toFixed(4)}.`
        : `Margin of error with this sample: ± ${id === 'prop' ? (f.margin * 100).toFixed(2) + ' points' : f.margin.toFixed(4)}.`;
    }
    out.innerHTML = `<div class="single-cards">${cards.map(c => `<div class="kpi"><small>${c[0]}</small><b>${c[1]}</b></div>`).join('')}</div><p class="help">${warn}</p><p class="help">${SAMPLING}</p>`;
    $('single-known').textContent = known;
    const result = `You need ${num(res.n)} participants in the analysis. ${got[0]}: ${got[1]}.${x.r > 0 ? ` Allowing for ${+(x.r * 100).toFixed(1)}% non-response, approach ${num(recruit)}.` : ''}`;
    const inputs = Object.entries({ ...m.fields, ...COMMON }).map(([k, f]) => `- ${f[0]}: ${x[k]}`);
    $('interpretation-content').innerHTML = `<h3>What the result means</h3><p>${result}</p><h3>Assumptions and why they matter</h3><ul>${[...m.assume, SAMPLING].map(a => `<li>${a}</li>`).join('')}</ul>`;
    $('report-preview').textContent = ['# Power Lab planning report', '## Study and method', m.name, m.formula, '## Inputs and assumptions', inputs.join('\n'), m.assume.map(a => `- ${a}`).join('\n'), '## Results', result, known, '## Limitations', SAMPLING, warn, 'Bias and measurement error are not corrected by a larger sample.', '## References and software', m.ref, 'Calculation checked with SciPy 1.17.0.', `Validation status: ${STATUS}`].filter(Boolean).join('\n\n');
    const files = code(x);
    for (const l of ['r', 'py']) {
      $(`code-${l}`).textContent = files[l];
      $(`explain-${l}`).textContent = m.formula;
      $(`versions-${l}`).textContent = l === 'r' ? 'Base R; not yet run by us.' : 'Tested versions: Python 3.12, SciPy 1.17.0';
    }
    setSlug(m.slug);
  } catch (e) {
    out.innerHTML = `<p role="alert">${e.message}</p>`;
    $('single-known').textContent = '';
    for (const i of ['interpretation-content', 'report-preview', 'code-r', 'code-py']) $(i).textContent = 'Correct the inputs on the Calculator tab.';
  }
}
function inputs() {
  $('single-inputs').innerHTML = Object.entries({ ...M[id].fields, ...COMMON }).map(([k, f]) => `<label class="field"><span>${f[0]}</span><input type="number" step="any" data-k="${k}" value="${values[id][k]}"><small class="help">${f[2]}</small></label>`).join('');
  $('single-inputs').querySelectorAll('input').forEach(i => i.addEventListener('input', () => { values[id][i.dataset.k] = i.value === '' ? NaN : Number(i.value); render(); }));
}
$('single-method').innerHTML = Object.entries(M).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('');
$('single-method').addEventListener('change', e => { id = e.target.value; $('single-n').value = ''; inputs(); render(); });
$('single-n').addEventListener('input', render);
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
  const on = b.dataset.mode === 'one';
  document.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b));
  $('single').hidden = !on;
  document.querySelector('#panel-calculator .calc-grid').hidden = on;
  if (on) render(); else $('tab-calculator').click();
}));
inputs();
