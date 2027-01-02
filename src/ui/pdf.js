// PDF export of the planning report. Runs in the browser with jsPDF (lib/, MIT).
import { authorize } from '../entitlements.js';
import { reportModel } from './report-model.js';
import { getSlug } from './report.js';
import { VERSION } from '../version.js';

// The built-in PDF fonts lack these characters.
const SAFE = { '−': '-', '√': 'sqrt ', 'α': 'alpha', 'ρ': 'rho', '≤': '<=', '≥': '>=' };
const safe = t => t.replace(/[−√αρ≤≥]/g, c => SAFE[c]);
const L = 18, W = 174, BOTTOM = 276;

const load = (tag, attrs) => new Promise((ok, fail) => {
  const el = Object.assign(document.createElement(tag), attrs, { onload: () => ok(el), onerror: fail });
  if (tag === 'script') document.head.append(el);
});

// All curve values, from the table of the mode on screen.
function curveData() {
  const mode = document.querySelector('[data-mode][aria-pressed="true"]')?.dataset.mode || 'groups';
  const table = document.querySelector({ groups: '#curve-table', one: '#single-table table', rounds: '#rounds-table table' }[mode]);
  if (!table) return null;
  const num = c => parseFloat(c.textContent.replace(/[,±]/g, ''));
  const rows = [...table.querySelectorAll('tbody tr')];
  const [x, y] = [...table.querySelectorAll('th')].map(c => c.textContent);
  return { x, y, points: rows.map(r => [num(r.cells[0]), num(r.cells[1])]), mark: rows.findIndex(r => r.classList.contains('is-required')), percent: rows[0]?.cells[1].textContent.includes('%') };
}

function graph(doc, c, top) {
  const h = 70, left = L + 14, w = W - 18;
  const xs = c.points.map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs);
  const max = c.percent ? 100 : Math.max(...c.points.map(p => p[1])) * 1.1;
  const X = v => left + (v - lo) / (hi - lo || 1) * w, Y = v => top + h - v / max * h;
  doc.setFontSize(8).setTextColor(70).setDrawColor(220).setLineWidth(0.2);
  for (let i = 0; i <= 4; i++) {
    const y = max * i / 4, x = lo + (hi - lo) * i / 4;
    doc.line(left, Y(y), left + w, Y(y));
    doc.text(c.percent ? `${y}%` : String(+y.toFixed(2)), left - 2, Y(y) + 1, { align: 'right' });
    doc.text(String(hi - lo > 10 ? Math.round(x) : +x.toFixed(2)), X(x), top + h + 5, { align: 'center' });
  }
  doc.setDrawColor(15, 118, 110).setLineWidth(0.6);
  c.points.slice(1).forEach((p, i) => doc.line(X(c.points[i][0]), Y(c.points[i][1]), X(p[0]), Y(p[1])));
  if (c.mark >= 0) doc.setFillColor(75, 55, 120).circle(X(c.points[c.mark][0]), Y(c.points[c.mark][1]), 1.4, 'F');
  doc.text(safe(c.x), left + w / 2, top + h + 10, { align: 'center' });
  doc.text(safe(c.y), L, top + h / 2 + 20, { angle: 90 });
  return top + h + 16;
}

export async function buildPdf(text, curve) {
  if (!window.jspdf) await load('script', { src: './lib/jspdf.umd.min.js' });
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  let y = 26;
  const room = need => { if (y + need > BOTTOM) { doc.addPage(); y = 26; } };
  const write = (t, { size = 10, bold = false, indent = 0, after = 2, keep = 0 } = {}) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size);
    const lines = doc.splitTextToSize(safe(t), W - indent), step = size * 0.47;
    room(Math.min(lines.length, 3) * step + keep);
    for (const line of lines) {
      room(step);
      doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(25).text(line, L + indent, y);
      y += step;
    }
    y += after;
  };
  for (const b of reportModel(text)) {
    if (b.type === 'h1') write(b.text, { size: 18, bold: true, after: 3 });
    else if (b.type === 'h2') {
      y += 3;
      const isCurve = /^(Power|Precision) curve$/.test(b.text) && curve?.points.length > 1;
      if (isCurve) room(148);
      write(b.text, { size: 13, bold: true, keep: 18 });
      if (isCurve) y = graph(doc, curve, y);
    } else if (b.type === 'h3') y += 2, write(b.text, { size: 11, bold: true, keep: 14 });
    else if (b.type === 'li') { room(5); doc.setFontSize(10).text('•', L + 1, y); write(b.text, { indent: 5, after: 0.8 }); }
    else if (b.type === 'p') write(b.text);
    else {
      const cw = W / b.rows[0].length;
      const cells = (row, bold) => { doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(8.5); return row.map(c => doc.splitTextToSize(safe(c), cw - 3)); };
      const draw = (row, bold) => {
        const parts = cells(row, bold), h = Math.max(...parts.map(p => p.length)) * 4 + 2;
        doc.setDrawColor(200).setLineWidth(0.2).setTextColor(25);
        parts.forEach((p, i) => { doc.rect(L + i * cw, y, cw, h); doc.text(p, L + i * cw + 1.5, y + 4); });
        y += h;
      };
      room(Math.min(b.rows.length, 8) * 6.5);
      b.rows.forEach((row, i) => {
        if (y + 14 > BOTTOM) { doc.addPage(); y = 26; if (i) draw(b.rows[0], true); }
        draw(row, i === 0);
      });
      y += 5;
    }
  }
  let mark = null;
  try {
    const img = await load('img', { src: './assets/power-lab-mark.svg' });
    const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
    canvas.getContext('2d').drawImage(img, 0, 0, 128, 128);
    mark = canvas.toDataURL('image/png');
  } catch { /* the header still carries the names */ }
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    if (mark) doc.addImage(mark, 'PNG', L, 7, 9, 9, 'mark');
    doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(59, 40, 100).text('Power Lab', L + (mark ? 12 : 0), 13);
    doc.setFont('helvetica', 'normal').setFontSize(9).text('AXORIENT', L + W, 13, { align: 'right' });
    doc.setDrawColor(59, 40, 100).setLineWidth(0.5).line(L, 18, L + W, 18);
    doc.setDrawColor(200).setLineWidth(0.2).line(L, 282, L + W, 282);
    doc.setFontSize(8).setTextColor(90).text(`Power Lab ${VERSION} | An Axorient product | Plan with evidence.`, L, 287);
    doc.text(`Page ${p} of ${pages}`, L + W, 287, { align: 'right' });
  }
  return doc;
}

const button = document.getElementById('btn-download-pdf');
const say = t => { button.textContent = t; setTimeout(() => { button.textContent = 'Download PDF'; }, 2500); };
button.addEventListener('click', async () => {
  const text = document.getElementById('report-preview').textContent;
  if (!text.startsWith('# ')) return say('Correct the inputs first');
  if (!await authorize('pdfExport')) return say('PDF export needs Pro');
  try { (await buildPdf(text, curveData())).save(`power-lab-${getSlug()}.pdf`); }
  catch (e) { console.error(e); say('PDF failed. Try again'); }
});
