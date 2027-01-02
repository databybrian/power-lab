// The curve of the calculator mode on screen, read from its table. Used by the PDF and the curve exports.
const TABLES = { groups: '#curve-table', one: '#single-table table', rounds: '#rounds-table table' };

export const currentMode = () => document.querySelector('[data-mode][aria-pressed="true"]')?.dataset.mode || 'groups';

export function curveData() {
  const table = document.querySelector(TABLES[currentMode()]);
  if (!table || table.closest('details')?.hidden) return null;
  const rows = [...table.querySelectorAll('tbody tr')];
  if (rows.length < 2) return null;
  const [x, y] = [...table.querySelectorAll('th')].map(c => c.textContent);
  const num = t => parseFloat(t.replace(/[,±]/g, ''));
  const cells = rows.map(r => [r.cells[0].textContent, r.cells[1].textContent]);
  return { x, y, labels: cells, points: cells.map(c => c.map(num)), mark: rows.findIndex(r => r.classList.contains('is-required')),
    percent: cells[0][1].includes('%'), xPercent: cells[0][0].includes('%') };
}
