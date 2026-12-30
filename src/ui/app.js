import {
  STATUS_BADGE,
  buildInterpretationHtml,
  buildReferenceCode,
  buildReportText,
  evaluateWarnings,
} from './reporting.js';

import {
  applyAdjustments,
  buildPowerCurve,
  cohensH,
  ENGINE_REGISTRY,
  PowerLabError,
  prop2UnpooledNormalPower,
} from '../engine/index.js';

const STATUS_BADGE = 'Implemented — Unvalidated (Stage 3 pending)';

const METHOD_META = {
  'PL-TT-IND-01': {
    label: 'Independent two-sample t-test',
    defaults: { d: 0.5, alpha: 0.05, power: 0.8, k: 1, alternative: 'two-sided' },
    fields: [
      { key: 'd', label: "Cohen's d", type: 'number', step: '0.05', min: '0.01' },
      { key: 'alpha', label: 'Alpha (α)', type: 'number', step: '0.01', min: '0.001', max: '0.99' },
      { key: 'power', label: 'Target power (1 − β)', type: 'number', step: '0.01', min: '0.05', max: '0.999' },
      { key: 'k', label: 'Allocation ratio k = n2 / n1', type: 'number', step: '0.1', min: '0.1' },
      { key: 'alternative', label: 'Alternative', type: 'select', options: ['two-sided', 'one-sided'] },
    ],
  },
  'PL-TT-PAIRED-01': {
    label: 'Paired t-test',
    defaults: { d: 0.5, alpha: 0.05, power: 0.8, alternative: 'two-sided' },
    fields: [
      { key: 'd', label: "Cohen's d (paired differences)", type: 'number', step: '0.05', min: '0.01' },
      { key: 'alpha', label: 'Alpha (α)', type: 'number', step: '0.01', min: '0.001', max: '0.99' },
      { key: 'power', label: 'Target power (1 − β)', type: 'number', step: '0.01', min: '0.05', max: '0.999' },
      { key: 'alternative', label: 'Alternative', type: 'select', options: ['two-sided', 'one-sided'] },
    ],
  },
  'PL-ANOVA-1W-01': {
    label: 'One-way ANOVA F-test',
    defaults: { f: 0.25, groups: 3, alpha: 0.05, power: 0.8 },
    fields: [
      { key: 'f', label: "Cohen's f", type: 'number', step: '0.05', min: '0.01' },
      { key: 'groups', label: 'Number of groups (k)', type: 'number', step: '1', min: '2' },
      { key: 'alpha', label: 'Alpha (α)', type: 'number', step: '0.01', min: '0.001', max: '0.99' },
      { key: 'power', label: 'Target power (1 − β)', type: 'number', step: '0.01', min: '0.05', max: '0.999' },
    ],
  },
  'PL-PROP-2-01': {
    label: 'Two independent proportions (Cohen’s h primary)',
    defaults: { p1: 0.3, p2: 0.45, alpha: 0.05, power: 0.8, k: 1, alternative: 'two-sided' },
    fields: [
      { key: 'p1', label: 'Proportion p1', type: 'number', step: '0.01', min: '0.001', max: '0.999' },
      { key: 'p2', label: 'Proportion p2', type: 'number', step: '0.01', min: '0.001', max: '0.999' },
      { key: 'alpha', label: 'Alpha (α)', type: 'number', step: '0.01', min: '0.001', max: '0.99' },
      { key: 'power', label: 'Target power (1 − β)', type: 'number', step: '0.01', min: '0.05', max: '0.999' },
      { key: 'k', label: 'Allocation ratio k = n2 / n1', type: 'number', step: '0.1', min: '0.1' },
      { key: 'alternative', label: 'Alternative', type: 'select', options: ['two-sided', 'one-sided'] },
    ],
  },
};

const state = {
  methodId: 'PL-TT-IND-01',
  paramsByMethod: Object.fromEntries(
    Object.entries(METHOD_META).map(([id, m]) => [id, { ...m.defaults }])
  ),
  adjustments: { m: 1, icc: 0, r: 0 },
  lastResult: null,
};

const $ = (id) => document.getElementById(id);

function showError(err) {
  const banner = $('error-banner');
  banner.hidden = false;
  if (err instanceof PowerLabError) {
    $('error-code').textContent = `PowerLabError · ${err.code}`;
    $('error-message').textContent = err.message;
    $('error-details').textContent = JSON.stringify(err.details, null, 2);
  } else {
    $('error-code').textContent = 'UNEXPECTED_ERROR';
    $('error-message').textContent = String(err?.message ?? err);
    $('error-details').textContent = '';
  }
}

function clearError() {
  $('error-banner').hidden = true;
}

function renderDynamicInputs() {
  const meta = METHOD_META[state.methodId];
  const params = state.paramsByMethod[state.methodId];
  const host = $('dynamic-inputs');
  host.innerHTML = '';

  meta.fields.forEach((f) => {
    const label = document.createElement('label');
    label.className = 'field';
    const span = document.createElement('span');
    span.textContent = f.label;
    label.appendChild(span);

    let control;
    if (f.type === 'select') {
      control = document.createElement('select');
      f.options.forEach((opt) => {
        const o = document.createElement('option');
        o.value = opt;
        o.textContent = opt;
        control.appendChild(o);
      });
      control.value = params[f.key];
      control.addEventListener('change', (e) => {
        state.paramsByMethod[state.methodId][f.key] = e.target.value;
        runCalculation();
      });
    } else {
      control = document.createElement('input');
      control.type = 'number';
      if (f.step) control.step = f.step;
      if (f.min) control.min = f.min;
      if (f.max) control.max = f.max;
      control.value = params[f.key];
      control.addEventListener('input', (e) => {
        const num = e.target.value === '' ? NaN : Number(e.target.value);
        state.paramsByMethod[state.methodId][f.key] = num;
      });
    }
    label.appendChild(control);
    host.appendChild(label);
  });
}

function buildCurveGrid(nBase) {
  const minN = Math.max(4, Math.floor(nBase * 0.4));
  const maxN = Math.max(minN + 12, Math.ceil(nBase * 1.6));
  const step = Math.max(1, Math.ceil((maxN - minN) / 24));
  const grid = new Set();
  for (let n = minN; n <= maxN; n += step) grid.add(n);
  grid.add(nBase);
  return [...grid].sort((a, b) => a - b);
}

function renderPowerCurve(points, targetPower, selectedN) {
  const width = 640;
  const height = 260;
  const pad = { top: 20, right: 24, bottom: 38, left: 48 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const xs = points.map((p) => p.n);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const xScale = (n) => pad.left + ((n - xMin) / Math.max(1, xMax - xMin)) * innerW;
  const yScale = (p) => pad.top + (1 - p) * innerH;

  const pathD = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xScale(pt.n).toFixed(2)} ${yScale(pt.power).toFixed(2)}`)
    .join(' ');
  const targetPt = points.find((pt) => pt.n === selectedN) ?? points[points.length - 1];

  $('curve-container').innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${height - pad.bottom}" stroke="#1e2d33" />
      <line x1="${pad.left}" y1="${height - pad.bottom}" x2="${width - pad.right}" y2="${height - pad.bottom}" stroke="#1e2d33" />
      <line x1="${pad.left}" y1="${yScale(targetPower).toFixed(2)}" x2="${width - pad.right}" y2="${yScale(targetPower).toFixed(2)}" stroke="#f59e0b" stroke-dasharray="4 4" />
      <path d="${pathD}" fill="none" stroke="#0d9488" stroke-width="2.5" />
      <circle cx="${xScale(targetPt.n).toFixed(2)}" cy="${yScale(targetPt.power).toFixed(2)}" r="5" fill="#0d9488" stroke="#f1f5f9" stroke-width="1.5" />
      <text x="${pad.left + 6}" y="${yScale(targetPower) - 6}" fill="#f59e0b" font-size="11">Target ${(targetPower * 100).toFixed(0)}%</text>
      <text x="${width / 2}" y="${height - 8}" fill="#94a3b8" font-size="11" text-anchor="middle">Sample size (n per group / units)</text>
      <text x="14" y="${height / 2}" fill="#94a3b8" font-size="11" text-anchor="middle" transform="rotate(-90 14 ${height / 2})">Power</text>
    </svg>
  `;

  const tbody = $('curve-table').querySelector('tbody');
  tbody.innerHTML = points
    .map((pt) => `<tr><td>${pt.n}</td><td>${(pt.power * 100).toFixed(2)}%</td></tr>`)
    .join('');
}

function runCalculation() {
  clearError();
  const methodId = state.methodId;
  const params = state.paramsByMethod[methodId];
  const entry = ENGINE_REGISTRY[methodId];

  try {
    const ss = entry.sampleSize(params);
    const nBase = ss.n1 ?? ss.nPerGroup ?? ss.n;
    const nTotalBase = ss.nTotal ?? (ss.n1 && ss.n2 ? ss.n1 + ss.n2 : nBase * (params.groups ?? 1));

    const adj = applyAdjustments({
      n0: nTotalBase,
      m: state.adjustments.m,
      icc: state.adjustments.icc,
      r: state.adjustments.r,
    });

    const curve = buildPowerCurve({
      methodId,
      params,
      sampleSizes: buildCurveGrid(nBase),
    });

    state.lastResult = { methodId, params, ss, nBase, nTotalBase, adj, curve };
    renderOutputs();
  } catch (err) {
    state.lastResult = null;
    showError(err);
  }
}

function renderOutputs() {
  const prop2Details =
  methodId === 'PL-PROP-2-01'
    ? {
        hVal: cohensH(params.p1, params.p2),
        primaryPow: ENGINE_REGISTRY['PL-PROP-2-01'].power({ ...params, n1: ss.n1, n2: ss.n2 }),
        unpooledPow: prop2UnpooledNormalPower({ ...params, n1: ss.n1, n2: ss.n2 }),
      }
    : null;

const warnings = evaluateWarnings({ methodId, params, adjustments: state.adjustments, adj });
$('caveat-flags').innerHTML = warnings
  .map(
    (w) =>
      `<div class="caveat caveat--${w.severity}"><strong>${w.code} · ${w.label}</strong> — ${w.message}</div>`
  )
  .join('');

$('interpretation-content').innerHTML = buildInterpretationHtml({
  methodId,
  methodLabel: METHOD_META[methodId].label,
  params,
  ss,
  nTotalBase,
  adj,
  adjustments: state.adjustments,
  prop2Details,
});

const reportText = buildReportText({
  methodId,
  methodLabel: METHOD_META[methodId].label,
  params,
  ss,
  nTotalBase,
  adj,
  adjustments: state.adjustments,
  curve,
  warnings,
  prop2Details,
});
$('report-preview').textContent = reportText;
$('code-preview').textContent = buildReferenceCode({ methodId, params });
  const { methodId, params, ss, nBase, nTotalBase, adj, curve } = state.lastResult;
  $('active-method-id').textContent = methodId;

  const kpis = [
    { label: 'Analyzable n (base)', value: String(nTotalBase) },
    { label: 'DEFF (Step 2)', value: adj.deff ? adj.deff.toFixed(3) : '1.000' },
    { label: 'Recruitment target (Step 3)', value: String(adj.nRecruit ?? adj.n_r ?? nTotalBase) },
    { label: 'Operational C × m (Step 4)', value: adj.clusters ? `${adj.clusters} × ${state.adjustments.m} = ${adj.nOperational}` : '—' },
  ];
  $('kpi-grid').innerHTML = kpis
    .map((k) => `<div class="kpi"><div class="kpi-label">${k.label}</div><div class="kpi-value">${k.value}</div></div>`)
    .join('');

  // PL-PROP-2-01 distinct display
  const propBox = $('prop2-comparison');
  if (methodId === 'PL-PROP-2-01') {
    propBox.hidden = false;
    const hVal = cohensH(params.p1, params.p2);
    const primaryPow = ENGINE_REGISTRY['PL-PROP-2-01'].power({ ...params, n1: ss.n1, n2: ss.n2 });
    const unpooledPow = prop2UnpooledNormalPower({ ...params, n1: ss.n1, n2: ss.n2 });
    $('prop2-primary-val').textContent = `h = ${hVal.toFixed(4)} · power = ${(primaryPow * 100).toFixed(2)}%`;
    $('prop2-unpooled-val').textContent = `power (z) = ${(unpooledPow * 100).toFixed(2)}%`;
  } else {
    propBox.hidden = true;
  }

  // Caveat flags (W-CLUSTER-01 / W-ATTRIT-01)
  const flags = adj.flags ?? adj.warnings ?? [];
  const caveatHost = $('caveat-flags');
  caveatHost.innerHTML = flags.length
    ? flags.map((f) => `<div class="caveat"><strong>${f.code ?? f}</strong>${f.message ? ` — ${f.message}` : ''}</div>`).join('')
    : '<div class="muted-sm">No active W-CLUSTER-01 or W-ATTRIT-01 caveats for current adjustment inputs.</div>';

  renderPowerCurve(curve, params.power, nBase);
  renderInterpretation();
  renderReportAndCode();
}

function renderInterpretation() {
  const { methodId, params, nTotalBase, adj } = state.lastResult;
  $('interpretation-content').innerHTML = `
    <p><strong>Quick interpretation (${METHOD_META[methodId].label}):</strong> To detect the specified effect at <code>α = ${params.alpha}</code> with <code>${(params.power * 100).toFixed(0)}%</code> target power, the base analyzable sample size is <strong>${nTotalBase}</strong>. After applying the locked Step 1–4 adjustments (DEFF → attrition rounding → cluster rounding), the recruitment target is <strong>${adj.nRecruit ?? adj.n_r ?? nTotalBase}</strong>.</p>
    <p><strong>Status:</strong> ${STATUS_BADGE}. External validation runs against pinned R <code>pwr</code> and Python <code>statsmodels</code> versions are pending GitHub execution.</p>
  `;
}

function buildReportText() {
  const { methodId, params, nTotalBase, adj } = state.lastResult;
  return [
    `# Power Lab — Methods Report`,
    `Method: ${methodId} (${METHOD_META[methodId].label})`,
    `Validation Status: ${STATUS_BADGE}`,
    `Inputs: ${JSON.stringify(params)}`,
    `Base analyzable sample (n0): ${nTotalBase}`,
    `Adjustments: m=${state.adjustments.m}, ICC=${state.adjustments.icc}, r=${state.adjustments.r}`,
    `Recruitment target: ${adj.nRecruit ?? adj.n_r ?? nTotalBase}`,
    `Active caveats: ${(adj.flags ?? adj.warnings ?? []).map((f) => f.code ?? f).join(', ') || 'None'}`,
  ].join('\n');
}

function renderReportAndCode() {
  $('report-preview').textContent = buildReportText();
  $('code-preview').textContent = `# Stage 3 Pending — run locally after GitHub push\n# Method: ${state.methodId}\n# R: pwr package | Python: statsmodels.stats.power`;
}

// Tab switching (preserves state)
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-selected', String(b === btn));
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.hidden = panel.id !== `panel-${btn.dataset.tab}`;
    });
  });
});

$('method-select').addEventListener('change', (e) => {
  state.methodId = e.target.value;
  renderDynamicInputs();
  runCalculation();
});
['adj-m', 'adj-icc', 'adj-r'].forEach((id) => {
  $(id).addEventListener('input', () => {
    state.adjustments = {
      m: Number($('adj-m').value),
      icc: Number($('adj-icc').value),
      r: Number($('adj-r').value),
    };
  });
});
$('btn-calculate').addEventListener('click', runCalculation);
$('btn-copy-report').addEventListener('click', () => navigator.clipboard?.writeText(buildReportText()));
$('btn-download-md').addEventListener('click', () => {
  const blob = new Blob([buildReportText()], { type: 'text/markdown' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `power-lab-${state.methodId}.md`;
  a.click();
});

renderDynamicInputs();
runCalculation();