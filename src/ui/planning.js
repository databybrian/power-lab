// Planning report: one structure for all three calculator modes.
import { VERSION } from '../version.js';
const list = a => a.filter(Boolean).map(t => `- ${t}`).join('\n');
export const STATUS = 'Selected checks passed. Not reviewed by a statistician.';

// Five curve points, including the planned one, read from the table shown on the Calculator tab.
function curveSection(sel) {
  const table = document.querySelector(sel);
  const rows = [...table.querySelectorAll('tbody tr')];
  if (table.closest('details')?.hidden || !rows.length) return '';
  const [x, y] = [...table.querySelectorAll('th')].map(c => c.textContent);
  const at = Math.max(0, rows.findIndex(r => r.classList.contains('is-required')));
  const pick = [...new Set([0, Math.round(at / 2), at, Math.round((at + rows.length - 1) / 2), rows.length - 1])];
  const cell = i => [...rows[i].cells].map(c => c.textContent);
  const title = /margin/i.test(y) ? 'Precision curve' : 'Power curve';
  return [`## ${title}`, `The curve shows ${y.toLowerCase()} by ${x.toLowerCase()}. At ${cell(at)[0]}, it is ${cell(at)[1]}.`,
    [`| ${x} | ${y} |`, '|---|---|', ...pick.map(i => `| ${cell(i).join(' | ')} |`)].join('\n')].join('\n\n');
}

export function planningReport(o) {
  const mode = document.querySelector(`[data-mode="${o.mode}"]`).textContent.trim();
  const collect = ['Define the primary outcome and pilot the data collection tool before fieldwork.',
    'Record the numbers approached, responding and usable, and compare them with the plan.',
    o.clustered && 'Record cluster identifiers (such as school and class) for every participant.',
    o.strata && 'Record each participant’s stratum.',
    o.paired && (o.matched ? 'Link the two members of each pair with a study code, not a name.' : 'Link the two measurements with a study code, not a name.'),
    o.compared && 'Use the same definitions, tools and procedures for each group or round.',
    'Obtain the required ethics approval and consent.'];
  return ['# Power Lab planning report', `Generated ${new Date().toISOString().slice(0, 10)}. Calculator version ${VERSION}.`,
    '## Study overview', list([`Calculator mode: ${mode}`, `Question: ${o.question}`, `Design: ${o.design}`, `Method: ${o.method}`, `Unit of analysis: ${o.unit || 'participants'}`, `Main result: ${o.result}`]),
    '## Sampling strategy', list([...o.sampling, 'Sampling frame and selection procedure: to be completed by the study team.']),
    '## Sample-size justification', o.statement, 'Basis for the assumed values: [state the prior study, pilot or smallest meaningful difference].',
    '### Inputs and assumptions', list(o.inputs), '### Approach', o.approach,
    '## Design adjustments', o.adjustments || 'No design, non-response or attrition adjustment was applied.',
    o.repeated && `### Repeated-cluster adjustment\n\n${o.repeated}`,
    o.sensitivity && `### Sensitivity analysis\n\nEach table changes two inputs and holds the others fixed.\n\n${o.sensitivity}`,
    curveSection(o.curve),
    '## Analysis plan', 'Fix the analysis plan before data collection.', o.analysis,
    '## Data collection guidance', list(collect),
    '## Interpretation', o.interpretation,
    '## Limitations', list(o.limitations),
    '## References', o.references,
    '## Validation information', `Calculator version: ${VERSION}. ${STATUS}`, o.software].filter(Boolean).join('\n\n');
}
