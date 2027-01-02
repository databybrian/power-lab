// Curve exports: copy image, PNG (1600 x 900) and CSV with its assumptions.
// Values come from the curve table and the planning report, so they match what is on screen.
import { curveData, currentMode } from './curve-data.js';
import { reportModel } from './report-model.js';
import { STATUS } from './planning.js';
import { getSlug } from './report.js';
import { VERSION } from '../version.js';

const NO_COPY = 'Copy unavailable. Use Download PNG.';
const $ = id => document.getElementById(id);

// The facts the exports need, taken from the report text.
function facts() {
  const text = $('report-preview').textContent;
  if (!text.startsWith('# ')) return null;
  const blocks = reportModel(text);
  const section = title => {
    const start = blocks.findIndex(b => b.type.startsWith('h') && b.text === title);
    if (start < 0) return [];
    const end = blocks.findIndex((b, i) => i > start && b.type.startsWith('h'));
    return blocks.slice(start + 1, end < 0 ? undefined : end);
  };
  const overview = Object.fromEntries(section('Study overview').map(b => b.text.split(/: (.*)/s).slice(0, 2)));
  const adjustments = section('Design adjustments').flatMap(b => b.type === 'table' ? b.rows : [b.text.split(/: (.*)/s).filter(Boolean)]);
  return { date: text.match(/Generated (\d{4}-\d{2}-\d{2})/)[1], method: overview.Method, mode: overview['Calculator mode'],
    inputs: section('Inputs and assumptions').filter(b => b.type === 'li').map(b => b.text.split(/: (.*)/s).slice(0, 2)), adjustments };
}

function labels(curve) {
  const mode = currentMode();
  const groups = mode === 'groups' ? $('fixed-label').textContent.toLowerCase() : '';
  const by = groups || (mode === 'one' ? 'analyzable participants' : curve.x.toLowerCase());
  const x = groups ? `Analyzable sample: ${groups}` : mode === 'one' ? 'Analyzable participants' : curve.x;
  const y = /margin/i.test(curve.y) ? curve.y : 'Statistical power';
  return { by, x, y, what: /margin/i.test(curve.y) ? 'margin of error' : 'power' };
}

// The dashed line: target power, or the margin of error asked for.
function targetLine(curve, f) {
  const margin = /margin/i.test(curve.y);
  const found = f.inputs.find(([k]) => k.startsWith(margin ? 'Margin of error' : 'Target power'));
  if (!found) return null;
  const v = Number(found[1]) * (curve.percent || curve.y.includes('points') ? 100 : 1);
  const shown = curve.percent ? `${+v.toFixed(1)}%` : curve.y.includes('points') ? `± ${+v.toFixed(2)} points` : `± ${v}`;
  return { v, text: `Dashed line: ${margin ? 'margin you asked for' : 'target power'} ${shown}` };
}

function wrap(g, text, width, max) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (g.measureText(next).width <= width || !lines.at(-1)) lines[lines.length - 1] = next; else lines.push(word);
  }
  if (lines.length <= max) return lines;
  const cut = lines.slice(0, max);
  while (g.measureText(`${cut[max - 1]} ...`).width > width && cut[max - 1].includes(' ')) cut[max - 1] = cut[max - 1].replace(/ [^ ]*$/, '');
  cut[max - 1] += ' ...';
  return cut;
}

async function image() {
  const curve = curveData(), f = facts();
  if (!curve || !f) return null;
  await Promise.all(['700 40px Archivo', '400 24px Figtree', '600 24px Figtree'].map(font => document.fonts.load(font)));
  const canvas = Object.assign(document.createElement('canvas'), { width: 1600, height: 900 });
  const g = canvas.getContext('2d'), name = labels(curve), L = 150, R = 1540;
  const font = (size, weight = 400, family = 'Figtree') => { g.font = `${weight} ${size}px ${family}, sans-serif`; };
  const text = (t, x, y, color = '#cbd5e1', align = 'left') => { g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y); };
  const line = (x1, y1, x2, y2, color, width = 1, dash = []) => {
    g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash);
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
  };
  g.fillStyle = '#0b1113'; g.fillRect(0, 0, 1600, 900);

  let y = 75;
  font(40, 700, 'Archivo');
  for (const t of wrap(g, `${f.method}: ${name.what} by ${name.by}`, 1480, 2)) { text(t, 60, y, '#f8fafc'); y += 50; }
  const extra = currentMode() === 'groups' ? f.adjustments.map(r => r.join(': ')) : [];
  const assumed = [...f.inputs.filter(([k]) => k !== 'Question').map(r => r.join(': ')), ...extra].map(t => t.replace(/\.$/, ''));
  font(22);
  for (const t of wrap(g, `Assumptions: ${assumed.join('; ')}`, 1480, 4)) { text(t, 60, y, '#94a3b8'); y += 30; }

  const target = targetLine(curve, f);
  const T = y + 40, B = 715;
  const xs = curve.points.map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs);
  const max = curve.percent ? 100 : Math.max(...curve.points.map(p => p[1]), target?.v || 0) * 1.05;
  const X = v => L + (v - lo) / (hi - lo || 1) * (R - L), Y = v => B - v / max * (B - T);
  const digits = (v, span) => v.toFixed(span > 10 ? 0 : 2);
  font(22);
  for (let i = 0; i <= 4; i++) {
    const v = max * i / 4, x = lo + (hi - lo) * i / 4;
    line(L, Y(v), R, Y(v), '#1f2d32', 2);
    text(curve.percent ? `${v}%` : digits(v, max), L - 14, Y(v) + 8, '#cbd5e1', 'right');
    text(curve.xPercent ? `${x.toFixed(1)}%` : digits(x, hi - lo), X(x), B + 36, '#cbd5e1', i === 4 ? 'right' : 'center');
  }
  if (target) line(L, Y(target.v), R, Y(target.v), '#f59e0b', 3, [14, 10]);
  g.strokeStyle = '#2dd4bf'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath();
  curve.points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1])));
  g.stroke();
  let note = target?.text || '';
  if (curve.mark >= 0) {
    const [px, py] = curve.points[curve.mark];
    line(X(px), B, X(px), Y(py), '#c9bdf0', 2, [6, 6]);
    g.fillStyle = '#c9bdf0'; g.beginPath(); g.arc(X(px), Y(py), 10, 0, 2 * Math.PI); g.fill();
    note = [`Planned point: ${curve.labels[curve.mark].join(', ')}`, note].filter(Boolean).join('. ');
  }
  font(22);
  text(note, R, B + 74, '#c9bdf0', 'right');
  text(name.x, (L + R) / 2, B + 106, '#cbd5e1', 'center');
  g.save(); g.translate(45, (T + B) / 2); g.rotate(-Math.PI / 2); text(name.y, 0, 0, '#cbd5e1', 'center'); g.restore();
  line(60, 852, 1540, 852, '#1f2d32', 2);
  font(20, 600);
  text(`Power Lab ${VERSION} | An Axorient product | ${f.date}`, 60, 882, '#94a3b8');
  return canvas;
}

const toBlob = canvas => new Promise((ok, fail) => canvas.toBlob(b => b ? ok(b) : fail(new Error('No image')), 'image/png'));

// A cell that starts like a formula is quoted as text, because stratum names are typed by the user.
const cell = v => {
  let t = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(t) && !Number.isFinite(Number(t))) t = `'${t}`;
  return /[",\r\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
};

function csv() {
  const curve = curveData(), f = facts();
  if (!curve || !f) return null;
  const name = labels(curve);
  const head = (label, percent) => percent ? `${label} (%)` : label;
  const rows = [['Power Lab version', VERSION], ['Date', f.date], ['Method', f.method], ['Mode', f.mode], ['Status', STATUS], [],
    ['Inputs'], ...f.inputs, [], ['Adjustments'], ...(f.adjustments.length ? f.adjustments : [['None']]), [],
    ['Curve'], [head(name.x, curve.xPercent), head(name.y, curve.percent), 'Planned'],
    ...curve.points.map((p, i) => [...p, i === curve.mark ? 'yes' : ''])];
  return '\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

function save(blob, ext) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: `power-lab-${getSlug()}-curve.${ext}` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const ACTIONS = {
  async copy(say) {
    if (!curveData() || !facts()) return say('Correct the inputs first');
    try {
      // The promise is passed straight to the clipboard so Safari keeps the click permission.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': image().then(toBlob) })]);
      say('Copied');
    } catch { say(NO_COPY); }
  },
  async png(say) {
    const canvas = await image();
    if (!canvas) return say('Correct the inputs first');
    save(await toBlob(canvas), 'png');
  },
  async csv(say) {
    const text = csv();
    if (!text) return say('Correct the inputs first');
    save(new Blob([text], { type: 'text/csv;charset=utf-8' }), 'csv');
  }
};

for (const box of document.querySelectorAll('.curve-export')) {
  const status = box.querySelector('[role="status"]');
  let timer;
  const say = t => { status.textContent = t; clearTimeout(timer); timer = setTimeout(() => { status.textContent = ''; }, 4000); };
  box.querySelectorAll('[data-export]').forEach(b => b.addEventListener('click', () =>
    ACTIONS[b.dataset.export](say).catch(e => { console.error(e); say('Export failed. Try again'); })));
}
