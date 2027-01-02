// Sampling design inputs and wording for One group mode.
const $ = id => document.getElementById(id);
const num = v => v.toLocaleString('en-US');
const value = id => $(id).value.trim() === '' ? null : Number($(id).value);

// One stratum per line: name, size, and for Neyman the SD (averages) or expected proportion (percentages).
function readStrata(method, neyman) {
  const text = $('d-strata').value.trim();
  if (!text) return null;
  return text.split('\n').filter(l => l.trim()).map(line => {
    const [name, size, spread] = line.split(',').map(s => s.trim());
    const v = spread === undefined || spread === '' ? NaN : Number(spread);
    if (neyman && method === 'prop' && !(v > 0 && v < 1)) throw new Error('For Neyman allocation, give each stratum an expected proportion between 0 and 1.');
    return { name, size: Number(size), sd: method === 'prop' ? Math.sqrt(v * (1 - v)) : v, spread: v };
  });
}

export function readDesign(method) {
  const bench = method === 'bench';
  $('d-pop').hidden = bench;
  $('d-method-field').hidden = bench;
  const how = bench ? 'proportional' : $('d-method').value;
  $('d-format').textContent = how !== 'neyman' ? 'One stratum per line: name, size. Example: North, 4000'
    : method === 'prop' ? 'One stratum per line: name, size, expected proportion. Example: North, 4000, 0.5'
    : 'One stratum per line: name, size, standard deviation. Example: North, 4000, 2.1';
  const m = value('d-m'), icc = value('d-icc'), cv = value('d-cv') ?? 0;
  if ((m === null) !== (icc === null)) throw new Error('For clustered sampling, enter both people per cluster and the ICC.');
  if (m === null && cv !== 0) throw new Error('Variation in cluster size applies only to clustered sampling.');
  const cluster = m === null ? null : { m, icc, cv };
  const N = bench ? null : value('d-n');
  const strata = readStrata(method, how === 'neyman');
  const lines = [];
  if (cluster) lines.push(`- People sampled per cluster: ${m}`, `- ICC: ${icc}`, `- Variation in cluster size (CV): ${cv}`);
  if (N !== null) lines.push(`- Population size: ${N}`);
  if (strata) lines.push(`- Allocation: ${how}`, ...strata.map(s => `- Stratum ${s.name}: size ${s.size}${how === 'neyman' ? `, ${method === 'prop' ? 'expected proportion' : 'SD'} ${s.spread}` : ''}`));
  return { on: Boolean(cluster || strata || N !== null), cluster, N, strata, method: how, lines };
}

export function resetDesign() {
  for (const id of ['d-m', 'd-icc', 'd-cv', 'd-n', 'd-strata']) $(id).value = '';
  $('d-method').value = 'proportional';
  $('design').open = false;
}

function steps(plan, d, r) {
  const out = [['Simple random sample', num(plan.base)]];
  if (d.cluster) out.push([`Design effect ${plan.deff.toFixed(3)}`, plan.afterDeff.toFixed(2)]);
  if (d.N !== null) out.push([`Finite population, N = ${num(d.N)}`, plan.afterFpc.toFixed(2)]);
  out.push([plan.rows ? 'Analyze, rounded up in each stratum' : 'Analyze, rounded up', num(plan.analyze)]);
  if (r > 0) out.push([`Non-response ${+(r * 100).toFixed(1)}%`, num(plan.approach)]);
  if (d.cluster) out.push([`Whole clusters: ${num(plan.clusters)} of ${d.cluster.m}`, num(plan.planned)]);
  return out;
}
export const stepLines = (plan, d, r) => steps(plan, d, r).map(([a, b]) => `- ${a}: ${b}`);
export const stepsHtml = (plan, d, r) => `<h4>How the number was built</h4><table class="steps"><tbody>${steps(plan, d, r).map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>`;

const head = plan => ['Stratum', 'Analyze', 'Approach', ...(plan.rows[0].clusters ? ['Clusters'] : [])];
const cells = (plan, x) => [x.name, num(x.analyze), num(x.approach), ...(plan.rows[0].clusters ? [num(x.clusters)] : [])];
const safe = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
export const strataHtml = plan => plan.rows ? `<div class="curve-scroll"><table><thead><tr>${head(plan).map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${plan.rows.map(x => `<tr>${cells(plan, x).map(c => `<td>${safe(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
export const strataLines = plan => [`| ${head(plan).join(' | ')} |`, `|${head(plan).map(() => '---').join('|')}|`, ...plan.rows.map(x => `| ${cells(plan, x).join(' | ')} |`)];

export function designNotes(plan, d, r) {
  const notes = [];
  if (plan.over) notes.push('Warning: the plan asks for more people than the population or a stratum holds. Consider including everyone or revising the inputs.');
  if (d.cluster) notes.push('Covers one sampling stage only (for example, schools or classes). Designs that sample schools and then classes are not yet supported, and a single value can understate the sample needed.', 'The design effect is an approximation. It depends on the ICC you enter, which should come from a pilot or a similar study. Results with few clusters are unreliable.');
  else notes.push('No clustering allowance. With clustered sampling, such as students sampled through schools, you will usually need more.');
  if (d.strata) notes.push('Strata split the total sample. The total does not assume any gain in precision from stratification, and each stratum may be too small to report on its own.');
  if (d.N !== null) notes.push('The finite population correction is an approximation when sampling is clustered or stratified.');
  else notes.push('Assumes the population is large compared with the sample.');
  if (!d.strata) notes.push('Assumes people or clusters are selected at random from a complete list.');
  if (r === 0) notes.push('Non-response is set to zero.');
  return notes;
}

export const DESIGN_REFS = d => [
  ...(d.cluster ? ['Eldridge, S. M., Ashby, D., & Kerry, S. (2006). Sample size for cluster randomized trials: effect of coefficient of variation of cluster size and analysis method. International Journal of Epidemiology, 35(5), 1292-1300. https://doi.org/10.1093/ije/dyl129'] : []),
  ...(d.N !== null ? ['Penn State STAT 415, lesson 6.3, estimating a proportion for a small, finite population. https://online.stat.psu.edu/stat415/book/export/html/863'] : []),
  ...(d.strata ? ['Penn State STAT 506, lesson 6, stratified sampling. https://online.stat.psu.edu/stat506/Lesson06'] : [])
];
