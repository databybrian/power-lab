import { interpretationHtml } from './interpret.js';
import { renderReport, getSlug } from './report.js';
import { HELP, friendlyError, drawCurve, renderHelper, updateFixed } from './calc.js';
import { renderBrowser } from './profiles.js';
import { evaluateWarnings, STATUS_BADGE as METHOD_BADGE } from './reporting.js';
import { applyAttritionToAllocation } from '../engine/adjustments.js';
import { buildPowerCurve, ENGINE_REGISTRY, PowerLabError } from '../engine/index.js';

import { parseProportions, wFromProportions } from '../engine/methods/chisq.js';

const STATUS_BADGE = 'In development: validation ongoing';

const META = {
  'PL-TT-ONE-01': { label: 'One group against a target value (one-sample t-test)', defaults: { d: .5, alpha: .05, power: .8, alternative: 'two-sided' }, fields: [['d', 'Signed standardized difference d = (mean − reference) / SD'], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)'], ['alternative', 'Alternative']] },
  'PL-TT-WELCH-01': { label: 'Two separate groups, different spread (Welch t-test)', defaults: { meanDiff: 5, sd1: 10, sd2: 15, alpha: .05, power: .8, k: 1, alternative: 'two-sided' }, fields: [['meanDiff', 'Absolute mean difference (Δ)'], ['sd1', 'Group 1 standard deviation'], ['sd2', 'Group 2 standard deviation'], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)'], ['k', 'Allocation ratio k = n2 / n1']] },
  'PL-PROP-PAIRED-01': { label: 'Same people or matched pairs (McNemar test)', defaults: { p12: .15, p21: .45, alpha: .05, power: .8, alternative: 'two-sided' }, fields: [['p12', 'Discordant probability p12 (first success, second failure)'], ['p21', 'Discordant probability p21 (first failure, second success)'], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)'], ['alternative', 'Alternative']] },
  'PL-TT-IND-01': { label: 'Two separate groups, equal variances (independent t-test)', defaults: { d: .5, alpha: .05, power: .8, k: 1, alternative: 'two-sided' }, fields: [['d', "Cohen's d"], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)'], ['k', 'Allocation ratio k = n2 / n1'], ['alternative', 'Alternative']] },
  'PL-TT-PAIRED-01': { label: 'Same people or matched pairs (paired t-test)', defaults: { d: .5, alpha: .05, power: .8, alternative: 'two-sided' }, fields: [['d', "Cohen's dz (standardized paired difference)"], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)'], ['alternative', 'Alternative']] },
  'PL-ANOVA-1W-01': { label: 'Three or more groups (one-way ANOVA)', defaults: { f: .25, groups: 3, alpha: .05, power: .8 }, fields: [['f', "Cohen's f"], ['groups', 'Number of groups (k)'], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)']] },
  'PL-PROP-2-01': { label: 'Two separate groups (two proportions)', defaults: { p1: .3, p2: .5, alpha: .05, power: .8, k: 1.5, alternative: 'two-sided' }, fields: [['p1', 'Proportion p1'], ['p2', 'Proportion p2'], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)'], ['k', 'Allocation ratio k = n2 / n1'], ['alternative', 'Alternative']] },
  'PL-CHI-IND-01': { label: 'Association between two categories (chi-square test of independence)', defaults: { rows: 3, cols: 3, w: .3, alpha: .05, power: .8 }, fields: [['rows', 'Rows (categories of the first variable)'], ['cols', 'Columns (categories of the second variable)'], ['w', "Cohen's w"], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)']] },
  'PL-CHI-GOF-01': { label: 'One category against expected shares (chi-square goodness of fit)', defaults: { props: '0.3, 0.4, 0.3', effect: 'alt', alt: '0.4, 0.4, 0.2', w: .3, alpha: .05, power: .8 }, fields: [['effect', 'How is the effect set?'], ['alt', 'Alternative proportions to detect, separated by commas'], ['props', 'Expected (null) proportions, separated by commas'], ['w', "Cohen's w"], ['alpha', 'Alpha (α)'], ['power', 'Target power (1 − β)']] }
};

const state = {
  pairing: 'same',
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
  ['kpi-grid', 'caveat-flags', 'curve-container', 'interpretation-content', 'report-preview', 'code-r', 'code-py']
    .forEach(id => $(id).replaceChildren());
  $('curve-table').querySelector('tbody').replaceChildren();
  $('method-status-badge').textContent = METHOD_BADGE;
  $('interpretation-content').textContent = 'No result. Correct the inputs on the Calculator tab.';
  $('report-preview').textContent = 'No result. Correct the inputs on the Calculator tab.';
  setExport(false);
}

function setExport(on) {
  $('btn-copy-report').disabled = !on;
  $('btn-download-md').disabled = !on;
  document.querySelectorAll('[data-copy], [data-save]').forEach(b => { b.disabled = !on; });
  $('btn-copy-report').textContent = 'Copy report';
}

function renderInputs() {
  $('method-full').textContent = META[state.methodId].label;
  const host = $('dynamic-inputs');
  host.replaceChildren();
  fieldsFor(state.methodId).forEach(([key, label]) => {
    const wrap = document.createElement('label');
    wrap.className = 'field';
    const caption = document.createElement('span');
    caption.textContent = label;
    wrap.appendChild(caption);
    let input;
    if (key === 'effect') {
      input = document.createElement('select');
      [['alt', 'From alternative proportions'], ['w', 'Advanced: enter Cohen’s w']].forEach(([value, text]) => input.add(new Option(text, value)));
    } else if (key === 'alternative') {
      input = document.createElement('select');
      ['two-sided', 'one-sided'].forEach(v => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = v === 'two-sided' ? 'Two-sided' : 'One-sided (direction you entered)';
        input.appendChild(o);
      });
    } else {
      input = document.createElement('input');
      input.type = ['props', 'alt'].includes(key) ? 'text' : 'number';
      if (!['props', 'alt'].includes(key)) input.step = ['groups', 'rows', 'cols'].includes(key) ? '1' : key === 'k' ? '0.1' : '0.01';
      if (!['d', 'props', 'alt'].includes(key)) {
        input.min = ['groups', 'rows', 'cols'].includes(key) ? '2' : key === 'p1' || key === 'p2' ? '0' : key === 'alpha' ? '0.001' : key === 'power' ? '0.05' : '0.001';
      }
      if (key === 'p1' || key === 'p2') input.max = '1';
      if (key === 'alpha') input.max = '.99';
      if (key === 'power') input.max = '.999';
    }
    input.value = state.params[state.methodId][key];
    input.addEventListener('change', () => {
      state.params[state.methodId][key] = ['alternative', 'props', 'alt', 'effect'].includes(key)
        ? input.value
        : (input.value === '' ? NaN : Number(input.value));
      if (key === 'effect') renderInputs();
      calculate();
    });
    wrap.appendChild(input);
    const help = document.createElement('small');
    help.className = 'help';
    const helpKey = key === 'd' && state.methodId === 'PL-TT-PAIRED-01' ? 'dz' : key;
    help.textContent = (isMatched(state.methodId) && HELP[helpKey + 'Matched']) || HELP[helpKey] || '';
    wrap.appendChild(help);
    host.appendChild(wrap);
  });
  renderHelper(state.methodId, (key, value) => {
    state.params[state.methodId][key] = value;
    renderInputs();
    calculate();
  }, isMatched(state.methodId));
  const paired = state.methodId.includes('PAIRED'), matched = isMatched(state.methodId);
  $('pairing-field').hidden = !paired;
  $('pairing-help').hidden = !matched;
  $('pairing').value = state.pairing;
  $('adj-help').textContent = matched ? 'Enter the expected percentage of recruited pairs in which one or both participants will be unavailable for analysis (0.10 means 10%).' : '';
  const attritionCaption = $('adj-r')?.previousElementSibling;
  if (attritionCaption) {
    attritionCaption.textContent = ['PL-TT-PAIRED-01', 'PL-PROP-PAIRED-01'].includes(state.methodId)
      ? (matched ? 'Expected share of incomplete pairs r (0 to <1)' : 'Expected complete-pair loss rate r (0 to <1)')
      : 'Expected participant attrition rate r (0 to <1)';
  }
}

const isMatched = id => id.includes('PAIRED') && state.pairing === 'matched';

// Goodness of fit shows either the alternative proportions or w, and the expected proportions first.
function fieldsFor(id) {
  if (id !== 'PL-CHI-GOF-01') return META[id].fields;
  const by = Object.fromEntries(META[id].fields.map(f => [f[0], f]));
  const effect = state.params[id].effect;
  return ['props', 'effect', effect === 'w' ? 'w' : 'alt', 'alpha', 'power'].map(k => by[k]);
}

// One rule for every method: a one-sided test runs in the direction of the values entered.
function engineParams(id, p) {
  const e = { ...p };
  if (id === 'PL-TT-IND-01') e.d = Math.abs(p.d);
  if (id === 'PL-TT-PAIRED-01') { e.d = Math.abs(p.d); e.dz = e.d; }
  if (id === 'PL-TT-ONE-01' && p.alternative === 'one-sided') e.alternative = p.d < 0 ? 'less' : 'greater';
  if (id === 'PL-PROP-PAIRED-01' && p.alternative === 'one-sided') e.alternative = p.p12 < p.p21 ? 'less' : 'greater';
  if (id === 'PL-CHI-GOF-01') {
    e.categories = parseProportions(p.props).length;
    if (p.effect !== 'w') e.w = wFromProportions(p.props, p.alt);
  }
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
    $('error-message').textContent = friendlyError(e, state.params[state.methodId], state.adjustments.r);
    $('fixed-out').textContent = '';
  }
}

function renderOutputs() {
  setExport(true);
  const { id, p, ep, ss, n, nTotal, adj, curve } = state.result;
  const warnings = evaluateWarnings({ methodId: id, params: p, ss, adjustments: state.adjustments, adj });
  $('method-status-badge').textContent = METHOD_BADGE;
  $('caveat-flags').innerHTML = warnings.map(v => '<div class="caveat"><strong>' + v.label + '</strong>: ' + v.message + '</div>').join('');
  $('interpretation-content').innerHTML = interpretationHtml({ methodId: id, params: ep, ss, nTotal, adj, r: state.adjustments.r, matched: isMatched(id) });
  const pairs = id.includes('PAIRED');
  const cards = [[isMatched(id) ? 'Matched pairs to analyze' : pairs ? 'Participants with complete measurements' : 'Participants needed', nTotal]];
  if (id === 'PL-ANOVA-1W-01') cards.push(['Participants per group', ss.nPerGroup + ' × ' + p.groups + ' groups']);
  else if (ss.df) cards.push(['Degrees of freedom', ss.df]);
  else if (ss.n1) cards.push(['Participants per group', ss.n1 + ' + ' + ss.n2]);
  cards.push(['Achieved power', (ss.achievedPower * 100).toFixed(1) + '%'], [isMatched(id) ? 'Matched pairs to recruit' : pairs ? 'Participants to recruit' : 'Number to recruit', adj.nRecruit]);
  if (isMatched(id)) cards.push(['People to recruit', 2 * adj.nRecruit]);
  $('kpi-grid').innerHTML = cards.map(v => '<div class="kpi"><div class="kpi-label">' + v[0] + '</div><div class="kpi-value">' + v[1] + '</div></div>').join('');
  updateFixed(id, ep, isMatched(id));
  drawCurve(curve, p.power, n, ss.achievedPower);
  renderReport({ matched: isMatched(id), methodId: id, methodLabel: META[id].label, params: p, ss, nTotalBase: nTotal, adj, adjustments: state.adjustments, curve, warnings, w: ep.w, inputs: fieldsFor(id).map(([key, label]) => key === 'effect' ? [label, p.effect === 'w' ? 'Cohen’s w entered directly' : `From alternative proportions (Cohen’s w ${ep.w.toFixed(3)})`] : [label, p[key]]) }, { matched: isMatched(id), methodId: id, params: ep, ss, nTotal, adj, r: state.adjustments.r }, ep);
}

function selectMethodInCalculator(id, example, { resetAttrition = false } = {}) {
  if (!META[id]) return;
  state.methodId = id;
  $('method-select').value = id;
  if (example) {
    state.pairing = 'same';
    state.params[id] = { ...state.params[id], ...example };
  }
  if (resetAttrition) {
    state.adjustments = { ...state.adjustments, r: 0 };
    $('adj-r').value = 0;
  }
  renderInputs();
  document.querySelector('[data-mode="groups"]').click();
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

renderBrowser(
  Object.fromEntries(Object.entries(META).map(([id, m]) => [id, m.label])),
  (id, example) => selectMethodInCalculator(id, example, { resetAttrition: Boolean(example) })
);

$('pairing').addEventListener('change', e => {
  state.pairing = e.target.value;
  renderInputs();
  calculate();
});
$('method-select').addEventListener('change', e => {
  state.methodId = e.target.value;
  renderInputs();
  calculate();
});
$('adj-r').addEventListener('change', () => {
  state.adjustments = { ...state.adjustments, r: Number($('adj-r').value) };
  calculate();
});
$('tab-calculator').addEventListener('click', () => setTimeout(() => { if (!document.querySelector('#panel-calculator .calc-grid').hidden) calculate(); }));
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
  a.download = 'power-lab-' + getSlug().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '') + '.md';
  a.click();
  URL.revokeObjectURL(url);
});

$('method-select').value = state.methodId;
renderInputs();
calculate();
