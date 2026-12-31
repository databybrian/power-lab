import { renderGuide } from './profiles.js';
import { buildInterpretationHtml, buildReferenceCode, buildReportText, evaluateWarnings } from './reporting.js';
import { applyAttritionToAllocation } from '../engine/adjustments.js';
import { buildPowerCurve, ENGINE_REGISTRY, PowerLabError } from '../engine/index.js';

const STATUS_BADGE = 'In development: validation ongoing';
const methodBadge = id => ['PL-TT-WELCH-01', 'PL-PROP-PAIRED-01'].includes(id)
  ? 'Implemented: validation pending'
  : 'Implemented: selected checks passed';

const META = {
  'PL-TT-ONE-01': { label: 'One group against a target value (one-sample t-test)', defaults: { d: .5, alpha: .05, power: .8, alternative: 'two-sided' }, fields: [['d', 'Signed standardised difference d = (mean − reference) / SD'], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)'], ['alternative', 'Alternative']] },
  'PL-TT-WELCH-01': { label: 'Two separate groups, different spread (Welch t-test)', defaults: { meanDiff: 5, sd1: 10, sd2: 15, alpha: .05, power: .8, k: 1, alternative: 'two-sided' }, fields: [['meanDiff', 'Absolute mean difference (Δ)'], ['sd1', 'Group 1 standard deviation'], ['sd2', 'Group 2 standard deviation'], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)'], ['k', 'Allocation ratio k = n2 / n1']] },
  'PL-PROP-PAIRED-01': { label: 'Same people measured twice (McNemar test)', defaults: { p12: .15, p21: .45, alpha: .05, power: .8, alternative: 'two-sided' }, fields: [['p12', 'Discordant probability p12 (first success, second failure)'], ['p21', 'Discordant probability p21 (first failure, second success)'], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)'], ['alternative', 'Alternative']] },
  'PL-TT-IND-01': { label: 'Two separate groups, similar spread (independent t-test)', defaults: { d: .5, alpha: .05, power: .8, k: 1, alternative: 'two-sided' }, fields: [['d', "Cohen's d"], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)'], ['k', 'Allocation ratio k = n2 / n1'], ['alternative', 'Alternative']] },
  'PL-TT-PAIRED-01': { label: 'Same people measured twice (paired t-test)', defaults: { d: .5, alpha: .05, power: .8, alternative: 'two-sided' }, fields: [['d', "Cohen's dz (standardised paired difference)"], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)'], ['alternative', 'Alternative']] },
  'PL-ANOVA-1W-01': { label: 'Three or more groups (one-way ANOVA)', defaults: { f: .25, groups: 3, alpha: .05, power: .8 }, fields: [['f', "Cohen's f"], ['groups', 'Number of groups (k)'], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)']] },
  'PL-PROP-2-01': { label: 'Two separate groups (two proportions)', defaults: { p1: .3, p2: .5, alpha: .05, power: .8, k: 1.5, alternative: 'two-sided' }, fields: [['p1', 'Proportion p1'], ['p2', 'Proportion p2'], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)'], ['k', 'Allocation ratio k = n2 / n1'], ['alternative', 'Alternative']] }
};

const state = {
  methodId: 'PL-TT-IND-01',
  params: Object.fromEntries(Object.entries(META).map(([id, m]) => [id, { ...m.defaults }])),
  adjustments: { r: 0 },
  result: null
};

const $ = id => document.getElementById(id);

function showError(e) {
  $('error-banner').hidden = false;
  $('error-message').textContent = e instanceof PowerLabError
    ? e.message
    : 'Something went wrong. Check the inputs and try again.';
}

function clearResults() {
  ['kpi-grid', 'caveat-flags', 'curve-container', 'interpretation-content', 'report-preview', 'code-preview']
    .forEach(id => $(id).replaceChildren());
  $('curve-table').querySelector('tbody').replaceChildren();
  $('method-status-badge').textContent = methodBadge(state.methodId);
  $('interpretation-content').textContent = 'No result. Correct the inputs on the Calculator tab.';
  $('report-preview').textContent = 'No result. Correct the inputs on the Calculator tab.';
  setExport(false);
}

function setExport(on) {
  $('btn-copy-report').disabled = !on;
  $('btn-download-md').disabled = !on;
  $('btn-copy-report').textContent = 'Copy report';
}

function renderInputs() {
  $('method-full').textContent = META[state.methodId].label;
  const host = $('dynamic-inputs');
  host.replaceChildren();
  META[state.methodId].fields.forEach(([key, label]) => {
    const wrap = document.createElement('label');
    wrap.className = 'field';
    const caption = document.createElement('span');
    caption.textContent = label;
    wrap.appendChild(caption);
    let input;
    if (key === 'alternative') {
      input = document.createElement('select');
      ['two-sided', 'one-sided'].forEach(v => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = v === 'two-sided' ? 'Two-sided' : 'One-sided (direction you entered)';
        input.appendChild(o);
      });
    } else {
      input = document.createElement('input');
      input.type = 'number';
      input.step = key === 'groups' ? '1' : key === 'k' ? '0.1' : '0.01';
      if (key !== 'd') {
        input.min = key === 'groups' ? '2' : key === 'p1' || key === 'p2' ? '0' : key === 'alpha' ? '0.001' : key === 'power' ? '0.05' : '0.001';
      }
      if (key === 'p1' || key === 'p2') input.max = '1';
      if (key === 'alpha') input.max = '.99';
      if (key === 'power') input.max = '.999';
    }
    input.value = state.params[state.methodId][key];
    input.addEventListener('change', () => {
      state.params[state.methodId][key] = key === 'alternative'
        ? input.value
        : (input.value === '' ? NaN : Number(input.value));
      calculate();
    });
    wrap.appendChild(input);
    host.appendChild(wrap);
  });
  const attritionCaption = $('adj-r')?.previousElementSibling;
  if (attritionCaption) {
    attritionCaption.textContent = ['PL-TT-PAIRED-01', 'PL-PROP-PAIRED-01'].includes(state.methodId)
      ? 'Expected complete-pair loss rate r (0 to <1)'
      : 'Expected participant attrition rate r (0 to <1)';
  }
}

// One rule for every method: a one-sided test runs in the direction of the values entered.
function engineParams(id, p) {
  const e = { ...p };
  if (id === 'PL-TT-IND-01') e.d = Math.abs(p.d);
  if (id === 'PL-TT-PAIRED-01') { e.d = Math.abs(p.d); e.dz = e.d; }
  if (id === 'PL-TT-ONE-01' && p.alternative === 'one-sided') e.alternative = p.d < 0 ? 'less' : 'greater';
  if (id === 'PL-PROP-PAIRED-01' && p.alternative === 'one-sided') e.alternative = p.p12 < p.p21 ? 'less' : 'greater';
  return e;
}

function adjusted(sampleSize, methodId) {
  const a = state.adjustments;
  return applyAttritionToAllocation({ methodId, sampleSize, attritionRate: a.r, groups: state.params[methodId]?.groups });
}

function grid(n) {
  const lo = Math.max(2, Math.floor(n * .4)), hi = Math.max(lo + 12, Math.ceil(n * 1.6));
  const step = Math.max(1, Math.ceil((hi - lo) / 24)), s = new Set();
  for (let x = lo; x <= hi; x += step) s.add(x);
  s.add(n);
  return [...s].sort((a, b) => a - b);
}

function draw(points, target, n) {
  const w = 640, h = 260, p = { top: 20, right: 24, bottom: 38, left: 48 };
  const lo = points[0].n, hi = points[points.length - 1].n;
  const X = x => p.left + (x - lo) / Math.max(1, hi - lo) * (w - p.left - p.right);
  const Y = y => p.top + (1 - y) * (h - p.top - p.bottom);
  const path = points.map((v, i) => (i ? 'L ' : 'M ') + X(v.n).toFixed(2) + ' ' + Y(v.power).toFixed(2)).join(' ');
  const chosen = points.find(v => v.n === n) || points[points.length - 1];
  $('curve-container').innerHTML = '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Sample size versus power"><line x1="' + p.left + '" y1="' + p.top + '" x2="' + p.left + '" y2="' + (h - p.bottom) + '" stroke="#1e2d33"/><line x1="' + p.left + '" y1="' + (h - p.bottom) + '" x2="' + (w - p.right) + '" y2="' + (h - p.bottom) + '" stroke="#1e2d33"/><line x1="'+ p.left + '" y1="' + Y(target) + '" x2="' + (w - p.right) + '" y2="' + Y(target) + '" stroke="#f59e0b" stroke-dasharray="4 4"/><path d="' + path + '" fill="none" stroke="#0d9488" stroke-width="2.5"/><circle cx="' + X(chosen.n) + '" cy="' + Y(chosen.power) + '" r="5" fill="#0d9488"/><text x="' + (p.left + 6) + '" y="' + (Y(target) - 6) + '" fill="#f59e0b">Target ' + (target * 100).toFixed(0) + '%</text></svg>';
  $('curve-table').querySelector('tbody').innerHTML = points.map(v => '<tr><td>' + v.n + '</td><td>' + (v.power * 100).toFixed(2) + '%</td></tr>').join('');
}

function calculate() {
  $('error-banner').hidden = true;
  try {
    const id = state.methodId, p = state.params[id], ep = engineParams(id, p);
    const entry = ENGINE_REGISTRY[id], ss = entry.sampleSize(ep);
    const n = ss.n1 ?? ss.nPerGroup ?? ss.n ?? ss.nPairs, nTotal = ss.totalAnalyzable, adj = adjusted(ss, id);
    const curve = buildPowerCurve({ methodId: id, params: ep, sampleSizes: grid(n) });
    state.result = { id, p, ep, ss, n, nTotal, adj, curve };
    renderOutputs();
  } catch (e) {
    state.result = null;
    clearResults();
    showError(e);
  }
}

function renderOutputs() {
  setExport(true);
  const { id, p, ep, ss, n, nTotal, adj, curve } = state.result;
  const warnings = evaluateWarnings({ methodId: id, params: p, ss, adjustments: state.adjustments, adj });
  $('method-status-badge').textContent = methodBadge(id);
  $('caveat-flags').innerHTML = warnings.map(v => '<div class="caveat"><strong>' + v.label + '</strong>: ' + v.message + '</div>').join('');
  $('interpretation-content').innerHTML = buildInterpretationHtml({ methodId: id, methodLabel: META[id].label, params: ep, ss, nTotalBase: nTotal, adj, adjustments: state.adjustments });
  $('report-preview').textContent = buildReportText({ methodId: id, methodLabel: META[id].label, params: p, ss, nTotalBase: nTotal, adj, adjustments: state.adjustments, curve, warnings, inputs: META[id].fields.map(([key, label]) => [label, p[key]]) });
  $('code-preview').textContent = buildReferenceCode({ methodId: id, params: ep, ss, adjustments: state.adjustments });
  const allocation = id === 'PL-TT-ONE-01' ? ss.n + ' observations'
    : id === 'PL-TT-WELCH-01' ? ss.n1 + ' + ' + ss.n2 + ' (Groups 1 + 2)'
    : id === 'PL-PROP-PAIRED-01' ? ss.nPairs + ' complete pairs'
    : id === 'PL-ANOVA-1W-01' ? ss.nPerGroup + ' per group × ' + p.groups + ' groups'
    : id === 'PL-TT-PAIRED-01' ? ss.n + ' pairs'
    : ss.n1 + ' + ' + ss.n2 + ' (Groups 1 + 2)';
  const cards = [
    ['Base analyzable sample', nTotal],
    ['Allocation', allocation],
    ['Recruitment target', adj.nRecruit],
    ['Achieved power after rounding', (ss.achievedPower * 100).toFixed(2) + '%']
  ];
  $('kpi-grid').innerHTML = cards.map(v => '<div class="kpi"><div class="kpi-label">' + v[0] + '</div><div class="kpi-value">' + v[1] + '</div></div>').join('');
  draw(curve, p.power, n);
}

function selectMethodInCalculator(id, example, { resetAttrition = false } = {}) {
  if (!META[id]) return;
  state.methodId = id;
  $('method-select').value = id;
  if (example) {
    state.params[id] = { ...state.params[id], ...example };
  }
  if (resetAttrition) {
    state.adjustments = { ...state.adjustments, r: 0 };
    $('adj-r').value = 0;
  }
  renderInputs();
  calculate();
  $('tab-calculator').click();
  window.scrollTo(0, 0);
}

document.querySelectorAll('.tab-btn').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.tab-btn').forEach(b => {
    const on = b === button;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.hidden = panel.id !== 'panel-' + button.dataset.tab;
  });
}));

// Keep the Start here method browser intact when present; fall back to renderGuide otherwise.
if ($('method-browser')) {
  window.PowerLabStartBrowser = {
    selectMethod(id, example) {
      selectMethodInCalculator(id, example, { resetAttrition: Boolean(example) });
    }
  };
} else {
  renderGuide(
    $('method-guide'),
    Object.fromEntries(Object.entries(META).map(([id, m]) => [id, m.label])),
    (id, example) => selectMethodInCalculator(id, example, { resetAttrition: Boolean(example) })
  );
}

$('method-select').addEventListener('change', e => {
  state.methodId = e.target.value;
  renderInputs();
  calculate();
});
$('adj-r').addEventListener('change', () => {
  state.adjustments = { ...state.adjustments, r: Number($('adj-r').value) };
  calculate();
});
$('btn-calculate').addEventListener('click', calculate);
$('btn-copy-report').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('report-preview').textContent);
    $('btn-copy-report').textContent = 'Copied';
  } catch {
    $('btn-copy-report').textContent = 'Copy unavailable';
  }
});
$('btn-download-md').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([$('report-preview').textContent], { type: 'text/markdown;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'power-lab-' + META[state.methodId].label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '') + '.md';
  a.click();
  URL.revokeObjectURL(url);
});

$('global-status-badge').textContent = STATUS_BADGE;
$('method-select').value = state.methodId;
renderInputs();
calculate();
