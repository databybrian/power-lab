// "One group" mode of the Calculator. Writes its own results, interpretation, report and code.
import { singleSampleSize, singleFixed, singleCurve } from '../engine/methods/single.js';
import { singleCode } from './single-code.js';
import { planningReport } from './planning.js';
import { setSlug } from './report.js';
import { planDesign, effectiveSize } from '../engine/sampling/design.js';
import { readDesign, resetDesign, stepsHtml, stepLines, designNotes, strataHtml, strataLines, DESIGN_REFS } from './design.js';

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

function drawSingle(x, base, d, n) {
  $('single-chart').hidden = false; // before drawing, so the width can be measured
  const box = $('single-curve'), power = id === 'bench';
  const moved = k => k === base ? n : planDesign(k, { cluster: d.cluster, N: d.N }).analyze;
  const points = [...new Map(singleCurve(id, x, base).map(v => [moved(v.n), { n: moved(v.n), y: v.y }])).values()].sort((a, b) => a.n - b.n);
  const show = v => power ? pct(v) : id === 'prop' ? '± ' + (v * 100).toFixed(2) + ' points' : '± ' + v.toFixed(3);
  const tick = v => power ? Math.round(v * 100) + '%' : id === 'prop' ? (v * 100).toFixed(1) : v.toFixed(2);
  const w = Math.max(280, box.clientWidth || 600), h = 260, L = 48, R = 14, T = 14, B = 44;
  const lo = points[0].n, hi = points.at(-1).n, top = power ? 1 : Math.max(...points.map(v => v.y), x.margin) * 1.05;
  const X = v => L + (v - lo) / Math.max(1, hi - lo) * (w - L - R), Y = v => T + (1 - v / top) * (h - T - B);
  const text = (a, b, c, anchor = 'middle', extra = '') => `<text x="${a}" y="${b}" text-anchor="${anchor}" fill="#cbd5e1" font-size="11" ${extra}>${c}</text>`;
  const line = (x1, y1, x2, y2, c, dash = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-dasharray="${dash}"/>`;
  const target = power ? x.power : x.margin, at = points.find(v => v.n === n).y;
  let g = '';
  for (let i = 0; i <= 4; i++) { const v = top * i / 4; g += line(L, Y(v), w - R, Y(v), '#1f2d32') + text(L - 6, Y(v) + 4, tick(v), 'end'); }
  for (let i = 0; i < 5; i++) { const v = Math.round(lo + i * (hi - lo) / 4); g += text(X(v), h - B + 16, v, i === 4 ? 'end' : 'middle'); }
  g += line(L, Y(target), w - R, Y(target), '#f59e0b', '6 4') + line(X(n), Y(0), X(n), Y(at), '#c9bdf0', '3 3');
  g += `<polyline fill="none" stroke="#2dd4bf" stroke-width="2.5" points="${points.map(v => X(v.n) + ',' + Y(v.y)).join(' ')}"/><circle cx="${X(n)}" cy="${Y(at)}" r="5" fill="#c9bdf0"/>`;
  const yName = power ? 'Statistical power' : id === 'prop' ? 'Margin of error (points)' : 'Margin of error';
  g += text((L + w - R) / 2, h - 8, 'Analyzable participants') + text(12, (T + h - B) / 2, yName, 'middle', `transform="rotate(-90 12 ${(T + h - B) / 2})"`);
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${yName} by sample size">${g}</svg>`;
  $('single-curve-note').textContent = `n = ${n}: ${show(at)}. Dashed line: ${power ? 'target power ' + pct(target) : 'margin you asked for, ' + show(target)}.`;
  $('single-table').innerHTML = `<summary>Show the ${points.length} curve values</summary><div class="curve-scroll"><table><thead><tr><th>Participants</th><th>${yName}</th></tr></thead><tbody>${points.map(v => `<tr${v.n === n ? ' class="is-required"' : ''}><td>${v.n}</td><td>${show(v.y)}</td></tr>`).join('')}</tbody></table></div>`;
}

function singleFixedValue(x, n, deff, N) {
  const f = singleFixed(id, x, Math.floor(effectiveSize(n, { deff, N }) + 1e-9));
  return id === 'bench' ? f.power : f.margin;
}

function render() {
  const x = values[id], m = M[id], out = $('single-out');
  try {
    if (Object.values(x).some(Number.isNaN)) throw new Error('Fill in every input with a number.');
    if (!(x.r >= 0 && x.r < 1)) throw new Error('Enter non-response as a decimal below 1, for example 0.10.');
    const res = singleSampleSize(id, x), d = readDesign(id);
    const plan = planDesign(res.n, { ...d, r: x.r }), recruit = plan.approach;
    const achieved = d.on ? singleFixedValue(x, plan.analyze, plan.deff, d.N) : res.achieved;
    const got = id === 'bench' ? ['Achieved power', pct(achieved)] : ['Margin of error', id === 'prop' ? '± ' + (achieved * 100).toFixed(2) + ' points' : '± ' + achieved.toFixed(4)];
    const cards = [['Participants needed', num(plan.analyze)], got, ['Number to approach', num(recruit)]];
    if (d.cluster) cards.push(['Clusters', num(plan.clusters)]);
    const warn = (id === 'prop' && Math.min(res.n * x.p, res.n * (1 - x.p)) <= 5) || (id === 'bench' && Math.min(res.n * x.p0, res.n * (1 - x.p0)) <= 5) ? 'Expected counts are 5 or fewer, so the normal approximation is unreliable here.' : '';
    let known = '';
    const n = $('single-n').value;
    if (n) {
      const worth = d.on ? Math.floor(effectiveSize(Number(n), { deff: plan.deff, N: d.N }) + 1e-9) : Number(n);
      if (d.on && !(worth >= 2)) throw new Error('This sample is too small for the design entered.');
      const f = singleFixed(id, x, worth);
      known = (d.on ? `Worth ${num(worth)} simple-random-sample participants. ` : '') + (id === 'bench' ? `Power with this sample: ${pct(f.power)}. Smallest effect detectable at your target power: ${f.detectable === null ? 'not reachable' : 'a proportion of ' + f.detectable.toFixed(4)}.`
        : `Margin of error with this sample: ± ${id === 'prop' ? (f.margin * 100).toFixed(2) + ' points' : f.margin.toFixed(4)}.`);
    }
    out.innerHTML = `<div class="single-cards">${cards.map(c => `<div class="kpi"><small>${c[0]}</small><b>${c[1]}</b></div>`).join('')}</div>${d.on ? stepsHtml(plan, d, x.r) : ''}${strataHtml(plan)}<p class="help">${warn}</p>${designNotes(plan, d, x.r).map(t => `<p class="help">${t}</p>`).join('')}`;
    $('single-known').textContent = known;
    const result = `You need ${num(plan.analyze)} participants in the analysis. ${got[0]}: ${got[1]}.${x.r > 0 ? ` Allowing for ${+(x.r * 100).toFixed(1)}% non-response, approach ${num(recruit)}.` : ''}${d.cluster ? ` Sample ${num(plan.clusters)} clusters of ${d.cluster.m}, ${num(plan.planned)} people in total.` : ''}`;
    const notes = designNotes(plan, d, x.r);
    const inputs = [...Object.entries({ ...m.fields, ...COMMON }).map(([k, f]) => `- ${f[0]}: ${x[k]}`), ...d.lines];
    $('interpretation-content').innerHTML = `<h3>What the result means</h3><p>${result}</p><h3>Assumptions and why they matter</h3><ul>${[...m.assume, ...notes].map(a => `<li>${a}</li>`).join('')}</ul>`;
    const files = singleCode(id, m.name, x, d.on ? { ...d, r: x.r } : null);
    drawSingle(x, res.n, d, plan.analyze);
    const est = id !== 'bench', level = +((1 - x.alpha) * 100).toFixed(1) + '%';
    $('report-preview').textContent = planningReport({ mode: 'one', question: m.name, design: 'One group', method: m.name, result,
      sampling: [d.cluster ? `Clusters are sampled, then about ${d.cluster.m} people in each. Assumed ICC: ${d.cluster.icc}. Variation in cluster size (CV): ${d.cluster.cv}.` : !d.strata && d.N === null && 'This plan assumes a simple random sample. No clustering, strata or finite population correction is applied.',
        d.strata && `The sample is split across ${d.strata.length} strata using ${d.method === 'neyman' ? 'Neyman' : 'proportional'} allocation.`, d.N !== null && `Population size: ${d.N}. A finite population correction is applied.`],
      statement: est ? `A sample of ${num(plan.analyze)} participants gives a margin of error of ${got[1]} at ${level} confidence.` : `A sample of ${num(plan.analyze)} participants gives ${got[1]} power to detect a proportion of ${x.p1} against a target of ${x.p0} at a two-sided alpha of ${x.alpha}.`,
      inputs: inputs.map(t => t.slice(2)), approach: m.formula,
      adjustments: d.on || x.r > 0 ? [stepLines(plan, d, x.r).join('\n'), plan.rows ? strataLines(plan).join('\n') : ''].join('\n\n') : '',
      curve: '#single-table', clustered: Boolean(d.cluster), strata: Boolean(d.strata),
      analysis: (id === 'bench' ? 'Compare the observed proportion with the target using a z-test. Report the proportion with a confidence interval.' : `Report the estimate with a ${level} confidence interval.`) + (d.cluster || d.strata ? ' Account for clustering and strata in the analysis. Use sampling weights where selection probabilities differ.' : ''),
      interpretation: [result, known, est ? 'The margin of error reflects sampling error only. It does not cover bias or measurement error.' : 'Power is the chance that the study detects an effect of the assumed size, if that effect is real.'].filter(Boolean).join('\n\n'),
      limitations: [...m.assume, ...notes, warn, 'Bias and measurement error are not corrected by a larger sample.'],
      references: [m.ref, ...(d.on ? DESIGN_REFS(d) : [])].join('\n'), software: 'Calculation checked with SciPy 1.17.0.' });
    for (const l of ['r', 'py']) {
      $(`code-${l}`).textContent = files[l];
      $(`explain-${l}`).textContent = m.formula;
      $(`versions-${l}`).textContent = l === 'r' ? 'Base R; not yet run by us.' : 'Tested versions: Python 3.12, SciPy 1.17.0';
    }
    setSlug(m.slug);
  } catch (e) {
    out.innerHTML = `<p role="alert">${e.message}</p>`;
    $('single-chart').hidden = true;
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
$('design').addEventListener('input', render);
$('design').addEventListener('change', render);
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
  const mode = b.dataset.mode, on = mode === 'one';
  document.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b));
  $('single').hidden = !on;
  $('error-banner').hidden = true;
  $('rounds').hidden = mode !== 'rounds';
  document.querySelector('#panel-calculator .calc-grid').hidden = mode !== 'groups';
  $('btn-copy-report').textContent = 'Copy report';
  if (on) { document.querySelectorAll('#btn-copy-report, #btn-download-md, [data-copy], [data-save]').forEach(e => { e.disabled = false; }); render(); } else if (mode === 'groups') $('tab-calculator').click();
}));
inputs();

// Used by the method profiles on Start here.
export const SINGLE_NAMES = Object.fromEntries(Object.entries(M).map(([k, m]) => [k, m.name]));
export function openSingle(method, example) {
  id = method;
  if (example) { values[id] = { ...values[id], ...example, r: 0 }; resetDesign(); }
  $('single-method').value = id;
  $('single-n').value = '';
  inputs();
  document.querySelector('[data-mode="one"]').click();
  $('tab-calculator').click();
  render();
  window.scrollTo(0, 0);
}
