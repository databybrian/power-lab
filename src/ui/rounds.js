// "Two rounds" mode of the Calculator: a repeated cross-sectional design. Writes its own report and code.
import { roundsPlan, roundsPowerAt, roundsSensitivity } from '../engine/methods/rounds.js';
import { roundsCode } from './rounds-code.js';
import { planningReport } from './planning.js';
import { setSlug } from './report.js';

const $ = id => document.getElementById(id);
const num = v => v.toLocaleString('en-US');
const pct = v => (v * 100).toFixed(1) + '%';
const STATUS = 'Selected checks passed. Not reviewed by a statistician.';
const MODES = { size: 'How many participants per round?', power: 'What power does my sample give?', mde: 'What is the smallest change I can detect?' };
const NAMES = { prop: 'Change in a percentage between two rounds', mean: 'Change in an average between two rounds' };
const F = {
  p1: ['First-round proportion', 0.4, 'Evidence. From a baseline, prior study or pilot.', x => x.outcome === 'prop'],
  p2: ['Second-round proportion', 0.5, 'Choice. The change that would matter, not the change you hope to see.', x => x.outcome === 'prop' && x.mode !== 'mde'],
  change: ['Change in the average', 0.5, 'Choice. The smallest change that would matter, in the units measured.', x => x.outcome === 'mean' && x.mode !== 'mde'],
  sd: ['Standard deviation', 2, 'Evidence. Expected spread, assumed the same in both rounds.', x => x.outcome === 'mean'],
  alpha: ['Alpha', 0.05, 'Choice. Two-sided.', () => true],
  power: ['Target power', 0.8, 'Choice. Chance of detecting the change if it is real.', x => x.mode !== 'power'],
  r1: ['Non-response, first round', 0, 'Evidence. From 0 to less than 1.', x => x.mode === 'size'],
  r2: ['Non-response, second round', 0, 'Evidence. From 0 to less than 1.', x => x.mode === 'size'],
  n1: ['Analyzed, first round', 400, 'Evidence. Participants with usable data.', x => x.mode !== 'size' && !x.isTwo],
  n2: ['Analyzed, second round', 400, 'Evidence. Participants with usable data.', x => x.mode !== 'size' && !x.isTwo]
};
const values = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, f[1]]));
const pick = () => ({ outcome: $('rounds-outcome').value, mode: $('rounds-mode').value, isTwo: $('w-stages').value === 'two' });

function read() {
  const x = { ...pick() };
  for (const [k, f] of Object.entries(F)) if (f[3](x)) {
    if (Number.isNaN(values[k])) throw new Error('Fill in every input with a number.');
    x[k] = values[k];
  }
  const v = id => $(id).value.trim() === '' ? null : Number($(id).value);
  const must = (id, what) => { if (v(id) === null) throw new Error(`Enter ${what}.`); return v(id); };
  if (x.isTwo) {
    x.cluster = null;
    x.two = { icc1: must('w-icc1', 'the ICC for the same class'), icc2: must('w-icc2', 'the ICC for the same school, different class') };
    if (x.mode === 'size') Object.assign(x.two, { m: must('w-pm', 'students per class'), k: must('w-pk', 'classes per school') });
    else {
      x.counts = [1, 2].map(r => ({ schools: must(`w-s${r}`, `schools in round ${r}`), classes: must(`w-c${r}`, `classes in round ${r}`), students: must(`w-u${r}`, `students in round ${r}`) }));
      [x.n1, x.n2] = x.counts.map(c => c.students);
    }
  } else {
    const m = v('w-m'), icc = v('w-icc'), cv = v('w-cv') ?? 0;
    if ((m === null) !== (icc === null)) throw new Error('For clustered sampling, enter both people per cluster and the ICC.');
    if (m === null && cv !== 0) throw new Error('Variation in cluster size applies only to clustered sampling.');
    x.cluster = m === null ? null : { m, icc, cv };
  }
  x.sameClusters = $('w-same').value;
  x.samePopulation = $('w-pop').value;
  return x;
}

const clustered = x => Boolean(x.two || x.cluster);
const TWO_FORMULA = 'Design effect = 1 + (m - 1) x ICC1 + m x (k - 1) x ICC2, with m participants per class (secondary unit), k classes per school (primary unit), ICC1 for the same class and ICC2 for the same school but a different class.';
const REPEATED = 'The same sampling clusters may be revisited at baseline and endline, but no reduction in the design effect has been applied for this feature. Such an adjustment requires a defensible estimate of cluster autocorrelation across rounds, which was not available. The calculation therefore uses the specified clustering assumptions without credit for repeated-cluster correlation. The resulting sample requirement should be interpreted alongside the sensitivity analysis.';

// What the calculation does, in words, for the report.
function approach(x, plan) {
  const out = [x.mode === 'size' ? 'Sample size is first calculated for a simple random sample in each round, then adjusted for the sampling design and non-response.'
    : 'Each achieved sample is divided by its design effect to give an effective sample size, which is then used to calculate ' + (x.mode === 'power' ? 'power.' : 'the smallest detectable change.')];
  if (x.two) {
    out.push('Two-stage sampling: schools (primary sampling units), then classes (secondary sampling units). School and class are treated as separate levels.', TWO_FORMULA,
      'Source: Heo and Leon (2008); Teerenstra et al. (2010), developed for cluster randomized trials. Applying it to two independent survey rounds is an adaptation.');
    if (x.mode === 'size') out.push('Whole schools are sampled: classes are rounded up to fill them.');
    else out.push(...x.counts.map((c, i) => `Round ${i + 1}: ${num(c.schools)} schools, ${num(c.classes)} classes, ${num(c.students)} students; averages ${(c.students / c.classes).toFixed(2)} students per class and ${(c.classes / c.schools).toFixed(2)} classes per school; design effect ${plan.deffs[i].toFixed(3)}; effective sample ${num(plan.worth[i])}.`));
  } else if (x.cluster) out.push('One-stage clustering: design effect = 1 + ((CV x CV + 1) x m - 1) x ICC (Eldridge et al., 2006).');
  else out.push('No clustering adjustment: a simple random sample is assumed.');
  return out;
}

const NAMES_V = { m: 'Students per class or cluster', k: 'Classes per school', icc: 'ICC', icc1: 'ICC1 (same class)', icc2: 'ICC2 (same school)' };
const tidy = v => Number(v.toFixed(3));
function defaults(x) {
  const uniq = a => [...new Set(a)];
  const iccs = v => uniq([tidy(v / 2), v, tidy(Math.min(1, v * 2))]);
  const sizes = v => uniq([Math.max(1, Math.round(v * 2 / 3)), v, Math.round(v * 4 / 3)]);
  if (x.two) return { icc1: iccs(x.two.icc1), icc2: iccs(x.two.icc2), ...(x.mode === 'size' ? { m: sizes(x.two.m), k: uniq([Math.max(1, x.two.k - 1), x.two.k, x.two.k + 1]) } : {}) };
  return x.cluster ? { m: sizes(x.cluster.m), icc: iccs(x.cluster.icc) } : {};
}
// A typed list replaces the default values for that input.
function sensitivityValues(x) {
  const out = defaults(x);
  for (const key of Object.keys(out)) {
    const text = $(`s-${key}`).value.trim();
    if (!text) continue;
    const list = text.split(',').map(s => Number(s.trim()));
    if (list.length > 6 || list.some(v => !Number.isFinite(v) || v < 0)) throw new Error('In the sensitivity analysis, enter up to 6 numbers separated by commas.');
    out[key] = list;
  }
  return out;
}
function cellText(x, p) {
  if (!p) return 'not allowed';
  if (x.mode === 'size') return `${num(p.rounds[0].analyze)}; ${x.two ? `${num(p.rounds[0].schools)} schools` : x.cluster ? `${num(p.rounds[0].clusters)} clusters` : ''}`;
  if (x.mode === 'power') return pct(p.achieved);
  const v = x.outcome === 'prop' ? p.rise : p.change;
  return v === null ? 'not reachable' : x.outcome === 'prop' ? 'to ' + pct(v) : v.toFixed(3);
}
function sensitivity(x) {
  const what = x.mode === 'size' ? `Analyzable sample per round and number of ${x.two ? 'schools' : 'clusters'} in round 1` : x.mode === 'power' ? 'Power' : x.outcome === 'prop' ? 'Smallest detectable rise' : 'Smallest detectable change';
  return roundsSensitivity(x, sensitivityValues(x)).map(g => ({
    title: `${what}, by ${NAMES_V[g.row]} (rows) and ${NAMES_V[g.col]} (columns)`,
    head: [`${NAMES_V[g.row]} / ${NAMES_V[g.col]}`, ...g.cols],
    body: g.rows.map((r, i) => [r, ...g.cells[i].map(p => cellText(x, p))])
  }));
}
const tableHtml = t => `<p class="help">${t.title}</p><div class="curve-scroll"><table><thead><tr>${t.head.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${t.body.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const tableText = t => [t.title, '', `| ${t.head.join(' | ')} |`, `|${t.head.map(() => '---').join('|')}|`, ...t.body.map(r => `| ${r.join(' | ')} |`)].join('\n');

function notes(x, plan) {
  const out = [];
  if (x.samePopulation === 'no') out.push('Warning: the two rounds cover different populations, so a difference between them may not be a change in either one.');
  else if (x.samePopulation === 'unknown') out.push('Check that both rounds cover the same population, ages and places.');
  out.push('Without a comparison group, a change cannot be attributed to a program.');
  out.push('Assumes different people in each round. If the same people are measured twice, use a paired method.');
  if (x.two) out.push(x.mode === 'size' ? 'Assumes equal class sizes and the same number of classes in every school.' : 'Approximate: uses average students per class and classes per school.',
    'If class sizes or classes per school vary substantially, this equal-size formula is not an exact calculation. How students are spread across classes, and classes across schools, then matters and is not used here.',
    'The same ICCs apply to each round. No credit is taken for returning to the same schools or classes. Results with few schools are unreliable.');
  else if (x.cluster) out.push('Covers one sampling stage only. If you sample schools and then classes, choose two stages.', 'The same design effect applies to each round. No credit is taken for returning to the same clusters. It depends on the ICC you enter; results with few clusters are unreliable.');
  else out.push('No clustering allowance. With clustered sampling, such as students sampled through schools, you will usually need more.');
  if (x.mode !== 'size') out.push('A sample already achieved does not by itself show that a study was adequately powered. This is power for an assumed change, not for the change observed.');
  if (x.mode === 'size' && x.r1 === 0 && x.r2 === 0) out.push('Non-response is set to zero.');
  if (x.outcome === 'prop') {
    const ns = plan.worth || [plan.base, plan.base];
    const second = x.mode === 'mde' ? plan.rise ?? plan.fall ?? x.p1 : x.p2;
    if (Math.min(ns[0] * x.p1, ns[0] * (1 - x.p1), ns[1] * second, ns[1] * (1 - second)) <= 5) out.push('Expected counts are 5 or fewer, so the normal approximation is unreliable here.');
  }
  return out;
}

function results(x, plan) {
  const prop = x.outcome === 'prop';
  if (x.mode === 'size') {
    const [a, b] = plan.rounds;
    const cards = [['Analyze per round', num(a.analyze)], ['Approach, first round', num(a.approach)], ['Approach, second round', num(b.approach)]];
    if (x.cluster) cards.push(['Clusters, first round', num(a.clusters)], ['Clusters, second round', num(b.clusters)]);
    if (x.two) for (const [label, p] of [['first round', a], ['second round', b]]) cards.push([`Schools, ${label}`, num(p.schools)], [`Classes, ${label}`, num(p.classes)], [`Students sampled, ${label}`, num(p.planned)]);
    const steps = [['Simple random sample per round', num(plan.base)]];
    if (clustered(x)) steps.push([`Design effect ${plan.deff.toFixed(3)}`, (plan.base * plan.deff).toFixed(2)]);
    steps.push(['Analyze per round, rounded up', num(a.analyze)]);
    if (x.r1 > 0 || x.r2 > 0) steps.push(['Approach after non-response', `${num(a.approach)} and ${num(b.approach)}`]);
    if (x.cluster) steps.push([`People in whole clusters of ${x.cluster.m}`, `${num(a.planned)} and ${num(b.planned)}`]);
    if (x.two) steps.push([`Schools of ${x.two.k} classes of ${x.two.m}`, `${num(a.schools)} and ${num(b.schools)}`], ['Students in whole schools', `${num(a.planned)} and ${num(b.planned)}`]);
    const text = `You need ${num(a.analyze)} analyzable participants in each round to detect this change with ${pct(x.power)} power. Approach ${num(a.approach)} in the first round and ${num(b.approach)} in the second.${x.cluster ? ` Sample ${num(a.clusters)} and ${num(b.clusters)} clusters of ${x.cluster.m}.` : ''}${x.two ? ` Sample ${num(a.schools)} and ${num(b.schools)} schools, each with ${x.two.k} classes of ${x.two.m} students.` : ''}`;
    return { cards, steps, text };
  }
  const steps = clustered(x) ? [[`Design effect`, x.two ? `${plan.deffs[0].toFixed(3)} and ${plan.deffs[1].toFixed(3)}` : plan.deff.toFixed(3)], ['Worth as a simple random sample', `${num(plan.worth[0])} and ${num(plan.worth[1])}`]] : [];
  if (x.mode === 'power') return { cards: [['Power', pct(plan.achieved)]], steps, text: `With ${num(x.n1)} and ${num(x.n2)} analyzed participants, power to detect this change is ${pct(plan.achieved)}.` };
  const cards = prop
    ? [['Smallest detectable rise', plan.rise === null ? 'Not reachable' : 'to ' + pct(plan.rise)], ['Smallest detectable fall', plan.fall === null ? 'Not reachable' : 'to ' + pct(plan.fall)]]
    : [['Smallest detectable change', plan.change === null ? 'Not reachable' : '± ' + plan.change.toFixed(3)]];
  return { cards, steps, text: `With ${num(x.n1)} and ${num(x.n2)} analyzed participants and ${pct(x.power)} power: ${cards.map(c => `${c[0].toLowerCase()} ${c[1]}`).join('; ')}${prop ? ` from ${pct(x.p1)}` : ''}.` };
}

function draw(x, plan) {
  const box = $('rounds-curve'), prop = x.outcome === 'prop', size = x.mode === 'size';
  let points, mark, xName, xTick;
  if (size) {
    const lo = Math.max(2, Math.floor(plan.base * 0.4)), hi = Math.ceil(plan.base * 1.6);
    const ks = [...new Set([...Array.from({ length: 25 }, (_, i) => Math.round(lo + i * (hi - lo) / 24)), plan.base])].sort((a, b) => a - b);
    const moved = k => Math.ceil(k * plan.deff - 1e-9); // same design effect as the result
    points = ks.map(k => ({ x: moved(k), y: roundsPowerAt(x, k, k) }));
    mark = moved(plan.base); xName = 'Analyzable participants per round'; xTick = v => num(Math.round(v));
  } else {
    const centre = prop ? x.p1 : 0;
    const target = x.mode === 'power' ? (prop ? x.p2 : x.change) : (prop ? plan.rise ?? plan.fall : plan.change);
    if (target === null) { box.innerHTML = ''; $('rounds-curve-note').textContent = ''; $('rounds-table').hidden = true; return; }
    let far = centre + 2 * (target - centre);
    if (prop) far = Math.min(0.999, Math.max(0.001, far));
    const vs = [...new Set([...Array.from({ length: 25 }, (_, i) => centre + i * (far - centre) / 24), target])].sort((a, b) => a - b);
    points = vs.map(v => ({ x: v, y: v === centre ? x.alpha : roundsPowerAt(x, ...plan.worth, v) }));
    mark = target; xName = prop ? 'Second-round proportion' : 'Change in the average';
    xTick = v => prop ? pct(v) : v.toFixed(2);
  }
  $('rounds-table').hidden = false;
  const w = Math.max(280, box.clientWidth || 600), h = 260, L = 44, R = 22, T = 14, B = 44;
  const lo = points[0].x, hi = points.at(-1).x, at = points.find(p => p.x === mark).y;
  const X = v => L + (v - lo) / (hi - lo || 1) * (w - L - R), Y = v => T + (1 - v) * (h - T - B);
  const text = (a, b, c, anchor = 'middle', extra = '') => `<text x="${a}" y="${b}" text-anchor="${anchor}" fill="#cbd5e1" font-size="11" ${extra}>${c}</text>`;
  const line = (x1, y1, x2, y2, c, dash = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-dasharray="${dash}"/>`;
  let g = '';
  for (let i = 0; i <= 4; i++) g += line(L, Y(i / 4), w - R, Y(i / 4), '#1f2d32') + text(L - 6, Y(i / 4) + 4, i * 25 + '%', 'end');
  for (let i = 0; i < 5; i++) { const v = lo + i * (hi - lo) / 4; g += text(X(v), h - B + 16, xTick(v), i === 4 ? 'end' : 'middle'); }
  if (x.mode !== 'power') g += line(L, Y(x.power), w - R, Y(x.power), '#f59e0b', '6 4');
  g += line(X(mark), Y(0), X(mark), Y(at), '#c9bdf0', '3 3') + `<polyline fill="none" stroke="#2dd4bf" stroke-width="2.5" points="${points.map(p => X(p.x) + ',' + Y(p.y)).join(' ')}"/><circle cx="${X(mark)}" cy="${Y(at)}" r="5" fill="#c9bdf0"/>`;
  g += text((L + w - R) / 2, h - 8, xName) + text(11, (T + h - B) / 2, 'Statistical power', 'middle', `transform="rotate(-90 11 ${(T + h - B) / 2})"`);
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Power by ${xName.toLowerCase()}">${g}</svg>`;
  $('rounds-curve-note').textContent = `${size ? 'n = ' + num(mark) : xTick(mark)}: power ${pct(at)}.${x.mode !== 'power' ? ` Dashed line: target power ${pct(x.power)}.` : ''}`;
  $('rounds-table').innerHTML = `<summary>Show the ${points.length} curve values</summary><div class="curve-scroll"><table><thead><tr><th>${xName}</th><th>Power</th></tr></thead><tbody>${points.map(p => `<tr${p.x === mark ? ' class="is-required"' : ''}><td>${xTick(p.x)}</td><td>${pct(p.y)}</td></tr>`).join('')}</tbody></table></div>`;
}

function render() {
  const out = $('rounds-out');
  try {
    const x = read(), plan = roundsPlan(x), res = results(x, plan), warn = notes(x, plan), name = NAMES[x.outcome];
    const tables = clustered(x) ? sensitivity(x) : [];
    $('rounds-sens').hidden = !clustered(x);
    $('rounds-sens-out').innerHTML = tables.map(tableHtml).join('');
    const usual = defaults(x);
    for (const key of ['m', 'k', 'icc', 'icc1', 'icc2']) {
      $(`s-${key}`).closest('label').hidden = !(key in usual);
      $(`s-${key}`).placeholder = (usual[key] || []).join(', ');
    }
    out.innerHTML = `<div class="single-cards">${res.cards.map(c => `<div class="kpi"><small>${c[0]}</small><b>${c[1]}</b></div>`).join('')}</div>${res.steps.length ? `<h4>How the number was built</h4><table class="steps"><tbody>${res.steps.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>` : ''}${warn.map(t => `<p class="help">${t}</p>`).join('')}`;
    const inputs = [`- Question: ${MODES[x.mode]}`, ...Object.entries(F).filter(([, f]) => f[3](x)).map(([k, f]) => `- ${f[0]}: ${x[k]}`),
      ...(x.two ? [`- ICC, same class: ${x.two.icc1}`, `- ICC, same school and different class: ${x.two.icc2}`, ...(x.mode === 'size' ? [`- Students per class: ${x.two.m}`, `- Classes per school: ${x.two.k}`] : [])] : []),
      ...(x.cluster ? [`- People sampled per cluster: ${x.cluster.m}`, `- ICC: ${x.cluster.icc}`, `- Variation in cluster size (CV): ${x.cluster.cv}`] : []),
      `- Same clusters in both rounds: ${$('w-same').selectedOptions[0].text}`, `- Same population in both rounds: ${$('w-pop').selectedOptions[0].text}`];
    const formula = x.outcome === 'prop' ? 'Two-proportion z-test with pooled variance under no change, applied to two independent rounds.' : 'Independent t-test with pooled variance (noncentral t), applied to two independent rounds.';
    const analysis = x.outcome === 'prop' ? 'Compare the two proportions, and report the difference with a confidence interval.' : 'Compare the two averages, and report the difference with a confidence interval.';
    const analysisPlan = clustered(x) ? `${analysis} The analysis must account for ${x.two ? 'both levels of clustering (classes within schools)' : 'clustering'}, for example with cluster-robust standard errors or a multilevel model.` : analysis;
    const refs = [x.outcome === 'prop' ? 'Fleiss, J. L., Levin, B., & Paik, M. C. (2003). Statistical methods for rates and proportions (3rd ed.), subject to formula confirmation.' : 'Cohen, J. (1988). Statistical power analysis for the behavioral sciences (2nd ed.).',
      ...(x.two ? ['Heo, M., & Leon, A. C. (2008). Statistical power and sample size requirements for three level hierarchical cluster randomized trials. Biometrics, 64(4), 1256-1262.', 'Teerenstra, S., Lu, B., Preisser, J. S., van Achterberg, T., & Borm, G. F. (2010). Sample size considerations for GEE analyses of three-level cluster randomized trials. Biometrics, 66(4), 1230-1237.'] : []),
      ...(x.cluster ? ['Eldridge, S. M., Ashby, D., & Kerry, S. (2006). International Journal of Epidemiology, 35(5), 1292-1300. https://doi.org/10.1093/ije/dyl129'] : [])];
    $('interpretation-content').innerHTML = `<h3>What the result means</h3><p>${res.text}</p><h3>Assumptions and why they matter</h3><ul>${warn.map(t => `<li>${t}</li>`).join('')}</ul><h3>Analysis plan</h3><p>${analysisPlan}</p>`;
    $('rounds-chart').hidden = false;
    draw(x, plan);
    $('report-preview').textContent = planningReport({ mode: 'rounds', question: MODES[x.mode], design: 'Repeated cross-sectional, two independent rounds', method: name, result: res.text,
      sampling: [x.two ? (x.mode === 'size' ? `Schools are sampled first, then ${x.two.k} classes per school and ${x.two.m} students per class. Assumed ICC: ${x.two.icc1} (same class), ${x.two.icc2} (same school, different class).` : x.counts.map((c, i) => `Round ${i + 1}: ${num(c.schools)} schools, ${num(c.classes)} classes, ${num(c.students)} students.`).join(' ')) : x.cluster ? `Clusters are sampled, then about ${x.cluster.m} people in each. Assumed ICC: ${x.cluster.icc}. Variation in cluster size (CV): ${x.cluster.cv}.` : 'This plan assumes a simple random sample. No clustering, strata or finite population correction is applied.',
        `Different people are sampled in each round. Same clusters: ${$('w-same').selectedOptions[0].text}. Same population: ${$('w-pop').selectedOptions[0].text}.`],
      statement: res.text, inputs: inputs.map(t => t.slice(2)), approach: [formula, ...approach(x, plan)].join('\n\n'),
      adjustments: res.steps.map(([a, b]) => `- ${a}: ${b}`).join('\n'),
      repeated: clustered(x) && x.sameClusters !== 'no' ? REPEATED : '', sensitivity: tables.map(tableText).join('\n\n'),
      curve: '#rounds-table table', clustered: clustered(x), compared: true, analysis: analysisPlan,
      interpretation: `${res.text}\n\nPower is the chance that the study detects an effect of the assumed size, if that effect is real.`,
      limitations: [...warn, 'Bias and measurement error are not corrected by a larger sample.'], references: refs.join('\n') });
    const files = roundsCode(name, x);
    for (const l of ['r', 'py']) {
      $(`code-${l}`).textContent = files[l];
      $(`explain-${l}`).textContent = formula;
      $(`versions-${l}`).textContent = l === 'r' ? 'Base R.' : 'Tested versions: Python 3.12, SciPy';
    }
    setSlug(x.outcome === 'prop' ? 'two-rounds-percentage' : 'two-rounds-average');
  } catch (e) {
    $('rounds-sens').hidden = true;
    out.innerHTML = '<p role="alert"></p>';
    out.firstChild.textContent = e.message;
    $('rounds-chart').hidden = true;
    for (const i of ['interpretation-content', 'report-preview', 'code-r', 'code-py']) $(i).textContent = 'Correct the inputs on the Calculator tab.';
  }
}

function inputs() {
  const x = pick();
  $('rounds-inputs').innerHTML = Object.entries(F).filter(([, f]) => f[3](x)).map(([k, f]) => `<label class="field"><span>${f[0]}</span><input type="number" step="any" data-w="${k}" value="${Number.isNaN(values[k]) ? '' : values[k]}"><small class="help">${f[2]}</small></label>`).join('');
  $('rounds-inputs').querySelectorAll('input').forEach(i => i.addEventListener('input', () => { values[i.dataset.w] = i.value === '' ? NaN : Number(i.value); render(); }));
}

$('rounds-mode').innerHTML = Object.entries(MODES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
// Show the inputs that belong to the chosen stages and question.
function stages() {
  const { isTwo, mode } = pick();
  $('w-one').hidden = isTwo;
  $('w-two').hidden = !isTwo;
  $('w-plan').hidden = mode !== 'size';
  $('w-counts').hidden = mode === 'size';
}
for (const id of ['rounds-outcome', 'rounds-mode', 'w-stages']) $(id).addEventListener('change', () => { stages(); inputs(); render(); });
$('rounds-sens').addEventListener('input', render);
$('rounds-design').addEventListener('input', render);
$('rounds-design').addEventListener('change', render);
document.querySelector('[data-mode="rounds"]').addEventListener('click', () => {
  document.querySelectorAll('#btn-copy-report, #btn-download-md, [data-copy], [data-save]').forEach(e => { e.disabled = false; });
  render();
});
stages();
inputs();
