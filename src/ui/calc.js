// Calculator helpers: input help, plain errors, curve, effect size helper, fixed sample size.
import { buildPowerCurve } from '../engine/index.js';
export const HELP = {
  d: 'Evidence. Expected difference between the means, in standard deviations.',
  dz: 'Evidence. Mean within-pair change divided by the SD of the changes.',
  f: 'Evidence. Spread of the group means relative to the SD within groups.',
  meanDiff: 'Evidence or choice. The expected difference, or the smallest one that matters.',
  sd1: 'Evidence. Expected spread, from prior studies or a pilot.',
  sd2: 'Evidence. Expected spread, from prior studies or a pilot.',
  p1: 'Evidence. Expected proportion in each group, from 0 to 1.',
  p2: 'Evidence. Expected proportion in each group, from 0 to 1.',
  p12: 'Evidence. Share of pairs changing yes to no.',
  p21: 'Evidence. Share of pairs changing no to yes.',
  dzMatched: 'Evidence. Mean within-pair difference divided by the SD of those differences. It is not an independent-groups Cohen’s d.',
  p12Matched: 'Evidence. Probability that a pair disagrees with the first group yes and the second no. Not a group’s overall proportion.',
  p21Matched: 'Evidence. Probability that a pair disagrees with the first group no and the second yes. Not a group’s overall proportion.',
  groups: 'Choice. Groups you will compare.',
  rows: 'Choice. At least 2.',
  cols: 'Choice. At least 2.',
  props: 'Choice. Fixed in advance, summing to 1. They are recorded in the report and do not change the sample size when you enter w.',
  effect: 'Choice. Proportions show which categories rise or fall; w alone does not.',
  alt: 'Evidence or choice. The distribution you want to be able to detect, summing to 1.',
  w: 'Evidence. Size of the departure you want to detect, from prior data or the smallest difference that matters.',
  alpha: 'Choice. Accepted risk of finding a difference when there is none.',
  power: 'Choice. Chance of detecting the assumed effect if it is real.',
  k: 'Choice. Size of group 2 divided by group 1.',
  alternative: 'Choice. Two-sided unless only one direction matters, decided in advance.'
};
const $ = id => document.getElementById(id);
const pct = v => (v * 100).toFixed(1) + '%';

export function friendlyError(e, p, r) {
  if (!(r >= 0 && r < 1)) return 'Enter attrition as a decimal below 1, for example 0.10.';
  if (Object.values(p).some(Number.isNaN)) return 'Fill in every input with a number.';
  if (!(p.power > 0 && p.power < 1)) return 'Enter power as a decimal, for example 0.80.';
  if (!(p.alpha > 0 && p.alpha < 1)) return 'Enter alpha as a decimal, for example 0.05.';
  if ('p1' in p && p.p1 === p.p2) return 'The two proportions must be different.';
  if ('p12' in p && p.p12 === p.p21) return 'p12 and p21 must be different.';
  if (p.d === 0 || p.f === 0 || p.w === 0 || p.meanDiff === 0) return 'The effect size cannot be zero.';
  return e.message.replace(/PL-[A-Z0-9-]+ /g, 'The calculation ').replace('en-GB', 'en-US');
}

export function drawCurve(points, target, n, achieved) {
  const box = $('curve-container');
  const w = Math.max(280, box.clientWidth || 640), h = 280, L = 52, R = 14, T = 14, B = 46;
  const lo = points[0].n, hi = points.at(-1).n;
  const X = x => L + (x - lo) / Math.max(1, hi - lo) * (w - L - R), Y = y => T + (1 - y) * (h - T - B);
  const text = (x, y, s, a = 'middle', extra = '') => `<text x="${x}" y="${y}" text-anchor="${a}" fill="#cbd5e1" font-size="11" ${extra}>${s}</text>`;
  const line = (x1, y1, x2, y2, c, dash = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-dasharray="${dash}"/>`;
  let s = '';
  for (const y of [0, .2, .4, .6, .8, 1]) s += line(L, Y(y), w - R, Y(y), '#1f2d32') + text(L - 6, Y(y) + 4, y * 100 + '%', 'end');
  for (let i = 0; i < 5; i++) { const v = Math.round(lo + i * (hi - lo) / 4); s += text(X(v), h - B + 16, v, i === 4 ? 'end' : 'middle'); }
  s += line(L, Y(target), w - R, Y(target), '#f59e0b', '6 4') + line(X(n), Y(0), X(n), Y(achieved), '#c9bdf0', '3 3');
  s += `<polyline fill="none" stroke="#2dd4bf" stroke-width="2.5" points="${points.map(v => X(v.n) + ',' + Y(v.power)).join(' ')}"/>`;
  s += `<circle cx="${X(n)}" cy="${Y(achieved)}" r="5" fill="#c9bdf0"/>`;
  s += text(w - R, Y(.12), `n = ${n}, power ${pct(achieved)}`, 'end') + text(w - R, Y(.04), `Dashed line: target ${pct(target)}`, 'end');
  s += text((L + w - R) / 2, h - 8, 'Analyzable sample: ' + $('fixed-label').textContent.toLowerCase()) + text(12, (T + h - B) / 2, 'Statistical power', 'middle', `transform="rotate(-90 12 ${(T + h - B) / 2})"`);
  const table = $('curve-table');
  const rows = points.some(v => v.n === n) ? points : [...points, { n, power: achieved }].sort((x, y) => x.n - y.n);
  table.querySelector('tbody').innerHTML = rows.map(v => `<tr${v.n === n ? ' class="is-required"' : ''}><td>${v.n}</td><td>${pct(v.power)}</td></tr>`).join('');
  table.closest('details').querySelector('summary').textContent = `Show the ${rows.length} curve values`;
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Power by sample size">${s}</svg>`;
}

const HELPERS = {
  'PL-TT-ONE-01': [['Expected mean', 'Reference value', 'Standard deviation'], v => (v[0] - v[1]) / v[2], 'd'],
  'PL-TT-IND-01': [['Group 1 mean', 'Group 2 mean', 'Standard deviation'], v => (v[1] - v[0]) / v[2], 'd'],
  'PL-TT-PAIRED-01': [['Mean before', 'Mean after', 'SD of the changes'], v => (v[1] - v[0]) / v[2], 'd'],
  'PL-ANOVA-1W-01': [['Group means, separated by commas', 'SD within groups'], (v, raw) => {
    const m = raw[0].split(',').filter(x => x.trim()).map(Number), a = m.reduce((x, y) => x + y, 0) / m.length;
    return m.length < 2 ? NaN : Math.sqrt(m.reduce((x, y) => x + (y - a) ** 2, 0) / m.length) / v[1];
  }, 'f']
};
export function renderHelper(id, apply, matched) {
  const host = $('helper'), h = matched && id === 'PL-TT-PAIRED-01' ? [['Mean in first group', 'Mean in second group', 'SD of the within-pair differences'], HELPERS[id][1], HELPERS[id][2]] : HELPERS[id];
  host.hidden = !h; host.open = false;
  if (!h) return;
  host.innerHTML = '<summary>Calculate from means and SDs</summary>' + h[0].map(l => `<label class="field"><span>${l}</span><input inputmode="${l.includes('commas') ? 'text' : 'decimal'}"></label>`).join('') + '<p class="help" aria-live="polite"></p><button type="button" class="tool-btn" disabled>Use this value</button>';
  const inputs = [...host.querySelectorAll('input')], out = host.querySelector('p'), btn = host.querySelector('button');
  let value;
  inputs.forEach(i => i.addEventListener('input', () => {
    const raw = inputs.map(x => x.value.trim());
    value = raw.every(Boolean) ? h[1](raw.map(Number), raw) : NaN;
    btn.disabled = !Number.isFinite(value) || value === 0;
    out.textContent = btn.disabled ? '' : `${h[2]} = ${value.toFixed(3)}`;
  }));
  btn.addEventListener('click', () => apply(h[2], Number(value.toFixed(4))));
}

const powerAt = (id, params, n) => buildPowerCurve({ methodId: id, params, sampleSizes: [n] })[0].power;
// Smallest effect (in the direction entered) that reaches the target power at this n.
function smallest(id, p, n) {
  if (id === 'PL-PROP-PAIRED-01' || 'w' in p) return null; // chi-square: sample size and power only
  const key = 'p1' in p ? 'p2' : 'f' in p ? 'f' : 'meanDiff' in p ? 'meanDiff' : 'd';
  const sign = key !== 'p2' && p[key] < 0 ? -1 : 1;
  const at = x => powerAt(id, { ...p, [key]: sign * x, ...('dz' in p ? { dz: x } : {}) }, n);
  let a = key === 'p2' ? p.p1 : 0, b = key === 'p2' ? 1 : key === 'meanDiff' ? Math.max(p.sd1, p.sd2) : 1;
  if (key !== 'p2') for (let i = 0; i < 12 && at(b) < p.power; i++) b *= 2;
  if (at(b) < p.power) return 'Not reachable with this sample';
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (at(m) >= p.power) b = m; else a = m; }
  const name = { p2: `p2 = %, with p1 = ${p.p1}`, d: 'd = %', f: 'f = %', meanDiff: 'mean difference = %' }[key];
  return name.replace('%', (sign * b).toFixed(3));
}
let current;
export function updateFixed(id, params, matched = current?.matched) {
  current = { id, params, matched };
  const pairs = id.includes('PAIRED'), two = ['PL-TT-IND-01', 'PL-TT-WELCH-01', 'PL-PROP-2-01'].includes(id);
  $('fixed-label').textContent = matched ? 'Matched pairs' : pairs ? 'Complete pairs' : two ? 'Participants in group 1' : id.includes('ANOVA') ? 'Participants per group' : 'Participants';
  const n = Number($('fixed-n').value), out = $('fixed-out');
  out.textContent = '';
  if (!$('fixed-n').value) return;
  try {
    if (!Number.isInteger(n) || n < 2 || n > 50000) throw new Error('Enter a whole number from 2 to 50,000.');
    const effect = smallest(id, params, n);
    out.innerHTML = `Power with this sample: <b>${pct(powerAt(id, params, n))}</b>` + (effect ? `<br>Smallest effect detectable at your target power: <b>${effect}</b>` : '');
  } catch (e) { out.textContent = e.message.replace(/PL-[A-Z0-9-]+ /g, ''); }
}
document.getElementById('fixed-n').addEventListener('input', () => current && updateFixed(current.id, current.params));
