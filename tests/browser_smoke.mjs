import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';

const root = process.cwd();
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const target = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (target !== root && !target.startsWith(root + sep)) throw new Error('Invalid path');
    const body = await readFile(target);
    res.writeHead(200, { 'content-type': mime[extname(target)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

await new Promise((resolveListen) => server.listen(4173, '127.0.0.1', resolveListen));
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));
const temp = await mkdtemp(resolve(tmpdir(), 'power-lab-browser-'));

try {
  const response = await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  if (!response?.ok()) throw new Error('Application did not load successfully.');
  if ((await page.locator('.method-item-btn').count()) !== 12) throw new Error('Start here must list twelve methods.');
  await page.locator('[data-method-id="PL-TT-IND-01"]').click();
  await page.locator('#mp-try-example').click();
  if (!(await page.locator('#kpi-grid').innerText()).includes('128')) throw new Error('Example did not load into the calculator.');
  await page.locator('#tab-start').click();
  await page.locator('[data-method-id="PL-ANOVA-1W-01"]').click();
  await page.locator('#mp-use-method').click();
  if ((await page.locator('#method-select').inputValue()) !== 'PL-ANOVA-1W-01') throw new Error('Use this method did not select the method.');
  await page.locator('#method-select').selectOption('PL-TT-IND-01');
  await page.locator('#kpi-grid .kpi').first().waitFor();
  const curveRows = await page.locator('#curve-table tbody tr').count();
  if (curveRows < 2 || await page.locator('#curve-table tr.is-required').count() > 1) throw new Error('Curve table is empty or marks more than one required size.');
  if ((await page.locator('#method-select').inputValue()) !== 'PL-TT-IND-01') throw new Error('Default independent t-test did not calculate.');

  const methods = [
    ['PL-TT-PAIRED-01', 'Cohen\'s dz'],
    ['PL-ANOVA-1W-01', 'Cohen\'s f'],
    ['PL-PROP-2-01', 'Proportion p1'],
    ['PL-PROP-PAIRED-01', 'Discordant probability p12'],
    ['PL-TT-IND-01', 'Cohen\'s d'],
  ];
  for (const [id, fieldText] of methods) {
    await page.locator('#method-select').selectOption(id);
    if ((await page.locator('#method-select').inputValue()) !== id) throw new Error('Method switch failed: ' + id);
    if (!(await page.locator('#dynamic-inputs').innerText()).includes(fieldText)) throw new Error('Expected inputs missing for ' + id);
    if (await page.locator('#error-banner').isVisible()) throw new Error('Unexpected calculation error for ' + id);
  }

  // Chi-square: agreed worked values, profiles, validation and report.
  for (const [id, n] of [['PL-CHI-IND-01', '133'], ['PL-CHI-GOF-01', '145']]) {
    await page.locator('#tab-start').click();
    await page.locator(`[data-method-id="${id}"]`).click();
    await page.locator('#mp-try-example').click();
    if (!(await page.locator('#kpi-grid').innerText()).includes(n)) throw new Error(`${id} example is wrong.`);
    if (!(await page.locator('#caveat-flags').innerText()).includes('does not check')) throw new Error(`${id} sparse-count warning is missing.`);
    const text = await page.evaluate(() => document.getElementById('report-preview').textContent);
    for (const want of ['degrees of freedom', 'Pearson, K. (1900)', '## Power curve']) if (!text.includes(want)) throw new Error(`${id} report is missing ${want}`);
  }
  const shares = page.locator('.calc-grid label.field').filter({ hasText: 'Expected (null) proportions' }).locator('input');
  await shares.fill('0.5, 0.4');
  await shares.dispatchEvent('change');
  if (!(await page.locator('#error-message').innerText()).includes('sum to 1')) throw new Error('Proportions that do not sum to 1 were not rejected.');
  await shares.fill('0.3, 0.4, 0.3');
  await shares.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'hidden' });

  await page.locator('#method-select').selectOption('PL-PROP-PAIRED-01');
  if (!(await page.locator('#caveat-flags').innerText()).includes('Exact McNemar test')) throw new Error('McNemar exact-test warning missing.');
  if (!(await page.locator('#report-preview').innerText()).includes('discordance structure')) throw new Error('McNemar discordance requirement missing from report.');

  await page.locator('#method-select').selectOption('PL-TT-WELCH-01');
  if (!(await page.locator('#caveat-flags').innerText()).includes('Welch approximation')) throw new Error('Welch approximation warning missing.');
  if (!(await page.locator('#report-preview').innerText()).includes('approximated with a noncentral t distribution')) throw new Error('Welch approximation is not explained in the report.');

  for (const id of ['PL-TT-ONE-01', 'PL-TT-IND-01', 'PL-TT-WELCH-01', 'PL-TT-PAIRED-01', 'PL-ANOVA-1W-01', 'PL-PROP-2-01', 'PL-PROP-PAIRED-01']) {
    await page.locator('#method-select').selectOption(id);
    const text = await page.locator('#report-preview').innerText();
    for (const heading of ['### Approach', '## References', '### Calculation reference', '### Foundational test reference', '### Software verification']) {
      if (!text.includes(heading)) throw new Error(`Report for ${id} is missing: ${heading}`);
    }
    if ((await page.locator('#method-status-badge').innerText()).includes('pending')) throw new Error('Outdated pending status for ' + id);
  }
  await page.locator('#tab-start').click();
  await page.locator('[data-method-id="PL-PROP-PAIRED-01"]').click();
  await page.locator('#mp-references-details summary').click();
  const references = await page.locator('#mp-references').innerText();
  if (!references.includes('No published source has been identified for this exact conditional power and sample-size calculation.')) throw new Error('McNemar calculation reference wording is missing.');
  if ((await page.locator('#mp-references a[href="https://doi.org/10.1007/BF02295996"]').count()) !== 1) throw new Error('McNemar foundational link is missing.');
  await page.locator('#tab-calculator').click();

  await page.locator('#method-select').selectOption('PL-TT-ONE-01');
  const oneEffect = page.locator('.calc-grid label.field').filter({ hasText: 'Signed standardized difference' }).locator('input');
  const oneAlternative = page.locator('.calc-grid label.field').filter({ hasText: 'Alternative' }).locator('select');
  await oneEffect.fill('-0.5');
  await oneEffect.dispatchEvent('change');
  await oneAlternative.selectOption('one-sided');
  if (await page.locator('#error-banner').isVisible()) throw new Error('One-sample lower-tail calculation failed.');
  await oneEffect.fill('0.5');
  await oneEffect.dispatchEvent('change');
  await oneAlternative.selectOption('two-sided');
  if (await page.locator('#error-banner').isVisible()) throw new Error('One-sample two-sided calculation failed.');

  await page.locator('#method-select').selectOption('PL-TT-IND-01');
  const alpha = page.locator('.calc-grid label.field').filter({ hasText: 'Alpha (α)' }).locator('input');
  await alpha.fill('1');
  await alpha.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'visible' });
  if (!(await page.locator('#error-message').innerText()).includes('alpha')) throw new Error('Invalid alpha was not rejected.');
  await alpha.fill('0.05');
  await alpha.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'hidden' });

  await page.locator('#method-select').selectOption('PL-PROP-2-01');
  const p2 = page.locator('.calc-grid label.field').filter({ hasText: 'Proportion p2' }).locator('input');
  await p2.fill('0.3');
  await p2.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'visible' });
  if (!(await page.locator('#error-message').innerText()).includes('two proportions must be different')) throw new Error('Equal proportions did not produce the expected validation error.');
  await p2.fill('0.5');
  await p2.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'hidden' });
  const targetPower = page.locator('.calc-grid label.field').filter({ hasText: 'Target power' }).locator('input');
  await targetPower.fill('0.05');
  await targetPower.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'visible' });
  if (!(await page.locator('#error-message').innerText()).includes('greater than alpha')) throw new Error('Target power at alpha was not rejected.');
  await targetPower.fill('0.8');
  await targetPower.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'hidden' });

  if (await page.locator('#adj-m').count() || await page.locator('#adj-icc').count()) throw new Error('Generic cluster adjustment controls must not be exposed in the current methods.');
  if (!(await page.locator('.adjustment-note').innerText()).includes('Clustered designs are not supported')) throw new Error('Cluster design limitation is not visible.');
  await page.locator('details:has(#adj-r) summary').click();
  await page.locator('#adj-r').fill('0.15');
  await page.locator('#adj-r').dispatchEvent('change');
  if (await page.locator('#error-banner').isVisible()) throw new Error('Attrition adjustment failed.');
  if (!(await page.locator('#caveat-flags').innerText()).includes('Attrition')) throw new Error('Attrition caveat missing.');

  await page.locator('#adj-r').fill('1');
  await page.locator('#adj-r').dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'visible' });
  if (!(await page.locator('#error-message').innerText()).includes('Enter attrition')) throw new Error('Invalid attrition was not rejected.');

  await page.locator('#adj-r').fill('0');
  await page.locator('#adj-r').dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'hidden' });

  await page.locator('#tab-report').click();
  const report = await page.locator('#report-preview').innerText();
  for (const want of ['## Sample-size justification', 'power to detect', '## Design adjustments', 'Calculator version 0.6.1']) if (!report.includes(want)) throw new Error('Report is missing ' + want);
  const generatedCode = await page.evaluate(() => document.getElementById('code-r').textContent + document.getElementById('code-py').textContent);
  if (!generatedCode.includes('power_at') || !generatedCode.includes('power_proportions_2indep') || generatedCode.includes('UNVERIFIED REFERENCE TEMPLATE')) throw new Error('Executable R/Python reference code was not generated.');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#btn-download-md').click(),
  ]);
  const exportPath = resolve(temp, download.suggestedFilename());
  await download.saveAs(exportPath);
  const exported = await readFile(exportPath, 'utf8');
  if (exported !== report) throw new Error('Downloaded Markdown does not match the on-screen report.');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#tab-calculator').click();
  const layout = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    calculatorVisible: !document.querySelector('#panel-calculator').hidden,
  }));
  if (!layout.calculatorVisible || layout.document > layout.viewport + 1) {
    const offenders = await page.evaluate(() => [...document.querySelectorAll('body *')]
      .map((el) => ({ tag: el.tagName, id: el.id, className: String(el.className || ''), left: Math.round(el.getBoundingClientRect().left), right: Math.round(el.getBoundingClientRect().right), width: Math.round(el.getBoundingClientRect().width), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }))
      .filter((x) => x.width > 0 && x.right > window.innerWidth + 1)
      .slice(0, 20));
    throw new Error('Mobile layout overflows horizontally: ' + JSON.stringify({ layout, offenders }));
  }

  // One group: profiles, curves, report and file name.
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.locator('#tab-start').click();
  for (const [id, n] of [['mean', '64'], ['prop', '385'], ['bench', '194']]) {
    await page.locator('#tab-start').click();
    await page.locator(`[data-method-id="${id}"]`).click();
    if (!(await page.locator('#mp-example-facts').innerText()).includes(`${n} participants`)) throw new Error(`${id} profile example is wrong.`);
    await page.locator('#mp-try-example').click();
    if (!(await page.locator('#single-out').innerText()).includes(n)) throw new Error(`${id} example did not load.`);
    if (await page.locator('#single-curve svg').count() !== 1 || await page.locator('#single-table tr.is-required').count() !== 1) throw new Error(`${id} curve is missing.`);
  }
  // Sampling design: agreed worked values, strata, errors.
  await page.locator('#tab-start').click();
  await page.locator('[data-method-id="prop"]').click();
  await page.locator('#mp-try-example').click();
  await page.locator('#design summary').click();
  await page.locator('#d-m').fill('20');
  if (!(await page.locator('#single-out').innerText()).includes('both people per cluster and the ICC')) throw new Error('Cluster size without ICC was not rejected.');
  await page.locator('#d-icc').fill('0.05');
  await page.locator('[data-k="r"]').fill('0.1');
  const cards = async () => (await page.locator('.single-cards b').allInnerTexts()).join(' ');
  const clustered = await cards();
  if (!/^751 .* 835 42$/.test(clustered)) throw new Error('Clustered worked value is wrong: ' + clustered);
  await page.locator('#d-n').fill('2000');
  if (!/^547 .* 608 31$/.test(await cards())) throw new Error('Finite population worked value is wrong: ' + await cards());
  await page.locator('#d-n').fill('');
  await page.locator('#d-strata').fill('North, 4000, 0.5\nSouth, 3000, 0.2\n<b>East, 2000, 0.3');
  await page.locator('#d-method').selectOption('neyman');
  if (await page.locator('#single-out .curve-scroll tbody tr').count() !== 3 || await page.locator('#single-out tbody b').count()) throw new Error('Strata table is wrong.');
  const shown = await page.locator('.single-cards b').first().innerText();
  if (!(await page.locator('#single-curve-note').innerText()).startsWith(`n = ${shown}:`)) throw new Error('Curve marker and card disagree with strata.');
  await page.setViewportSize({ width: 360, height: 800 });
  if (await page.locator('#single-out .curve-scroll').evaluate(e => e.scrollWidth > e.clientWidth + 1)) throw new Error('Strata table is clipped at 360px.');
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.locator('#tab-report').click();
  const planned = await page.locator('#report-preview').innerText();
  for (const want of ['## Design adjustments', 'Stratum North', 'Eldridge', 'STAT 506']) if (!planned.includes(want)) throw new Error('Report is missing ' + want);
  if (!(await page.evaluate(() => document.getElementById('code-py').textContent)).includes('PLAN')) throw new Error('Design steps are missing from the code.');
  await page.locator('#tab-calculator').click();
  await page.locator('#single-method').selectOption('bench');
  if (await page.locator('#d-pop').isVisible() || await page.locator('#d-method-field').isVisible()) throw new Error('Target test must not offer population size or Neyman.');

  await page.locator('#tab-report').click();
  const [oneFile] = await Promise.all([page.waitForEvent('download'), page.locator('#btn-download-md').click()]);
  if (oneFile.suggestedFilename() !== 'power-lab-proportion-against-target.md') throw new Error('Wrong one-group report file name: ' + oneFile.suggestedFilename());
  await page.setViewportSize({ width: 360, height: 800 });
  await page.locator('#tab-calculator').click();
  if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)) throw new Error('One-group mode overflows at 360px.');

  // Two rounds: agreed worked values, three questions, report and return to groups.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.locator('#tab-calculator').click();
  await page.locator('[data-mode="rounds"]').click();
  await page.locator('#rounds-design summary').click();
  await page.locator('#w-m').fill('30');
  await page.locator('#w-icc').fill('0.05');
  await page.locator('[data-w="r1"]').fill('0.1');
  await page.locator('[data-w="r2"]').fill('0.1');
  const two = async () => (await page.locator('#rounds-out .kpi b').allInnerTexts()).join(' | ');
  if (await two() !== '951 | 1,057 | 1,057 | 36 | 36') throw new Error('Two-round worked value is wrong: ' + await two());
  await page.locator('#rounds-mode').selectOption('power');
  await page.locator('[data-w="n1"]').fill('1070');
  await page.locator('[data-w="n2"]').fill('1420');
  if (await two() !== '88.8%') throw new Error('Two-round power is wrong: ' + await two());
  await page.locator('#rounds-mode').selectOption('mde');
  if (!(await two()).startsWith('to 48.8%')) throw new Error('Smallest detectable change is wrong: ' + await two());
  if (await page.locator('#rounds-curve svg').count() !== 1) throw new Error('Two-round curve is missing.');
  if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)) throw new Error('Two rounds overflows at 360px.');
  await page.locator('#tab-report').click();
  await page.locator('#tab-calculator').click();
  await page.waitForTimeout(100);
  const twoReport = await page.evaluate(() => document.getElementById('report-preview').textContent);
  for (const want of ['Repeated cross-sectional', 'Analysis plan', '48.8%']) if (!twoReport.includes(want)) throw new Error('Two-round report lost or missing: ' + want);
  // Two stages: planning, sensitivity, separate achieved counts, report approach.
  await page.locator('#rounds-mode').selectOption('size');
  await page.locator('#w-stages').selectOption('two');
  for (const [id, v] of [['#w-pm', '30'], ['#w-pk', '2'], ['#w-icc1', '0.05'], ['#w-icc2', '0.03']]) await page.locator(id).fill(v);
  if (await two() !== '1,300 | 1,445 | 1,445 | 25 | 50 | 1,500 | 25 | 50 | 1,500') throw new Error('Two-stage plan is wrong: ' + await two());
  await page.locator('#rounds-sens summary').click();
  if (await page.locator('#rounds-sens-out table').count() !== 2) throw new Error('Planning sensitivity needs two tables.');
  if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)) throw new Error('Two stages overflows at 360px.');
  await page.locator('#rounds-mode').selectOption('power');
  for (const [id, v] of [['s1', '18'], ['c1', '36'], ['u1', '1080'], ['s2', '24'], ['c2', '48'], ['u2', '1440']]) await page.locator('#w-' + id).fill(v);
  if (await page.locator('[data-w="n1"]').count() || await page.locator('#rounds-sens-out table').count() !== 1) throw new Error('Achieved two-stage inputs are wrong.');
  const staged = await page.evaluate(() => document.getElementById('report-preview').textContent);
  for (const want of ['## Approach', 'Round 2: 24 schools, 48 classes', 'Heo', '## Sensitivity analysis', '## Repeated-cluster adjustment', 'not an exact calculation']) if (!staged.includes(want)) throw new Error('Two-stage report is missing ' + want);
  await page.locator('#w-same').selectOption('no');
  if ((await page.evaluate(() => document.getElementById('report-preview').textContent)).includes('Repeated-cluster')) throw new Error('Repeated-cluster section shown for different clusters.');
  await page.locator('#w-stages').selectOption('one');
  await page.locator('#rounds-mode').selectOption('mde');

  await page.locator('#rounds-outcome').selectOption('mean');
  if (!(await two()).startsWith('±')) throw new Error('Average outcome failed: ' + await two());
  await page.locator('[data-mode="groups"]').click();
  if (await page.locator('#rounds').isVisible() || !(await page.locator('#panel-calculator .calc-grid').isVisible())) throw new Error('Returning to Compare groups failed.');

  // Curve exports in all three modes: PNG size, CSV content and the copy fallback.
  await page.locator('#tab-calculator').click();
  for (const [mode, box, method] of [['groups', '.chart-card', 'Method,'], ['one', '#single-chart', 'Method,'], ['rounds', '#rounds-chart', 'Method,Change in']]) {
    await page.locator(`[data-mode="${mode}"]`).click();
    const take = async kind => {
      const [file] = await Promise.all([page.waitForEvent('download'), page.locator(`${box} [data-export="${kind}"]`).click()]);
      const path = resolve(temp, file.suggestedFilename());
      await file.saveAs(path);
      if (!file.suggestedFilename().endsWith(`-curve.${kind}`)) throw new Error(`Wrong ${kind} file name: ${file.suggestedFilename()}`);
      return readFile(path);
    };
    const png = await take('png');
    if (png.readUInt32BE(16) !== 1600 || png.readUInt32BE(20) !== 900) throw new Error(`${mode} PNG is not 1600 x 900.`);
    const csv = (await take('csv')).toString('utf8');
    for (const want of ['Power Lab version,0.6.1', 'Date,', method, 'Mode,', 'Status,Selected checks passed.', 'Inputs', 'Adjustments', 'Planned', ',yes']) {
      if (!csv.includes(want)) throw new Error(`${mode} CSV is missing ${want}`);
    }
    await page.evaluate(() => { navigator.clipboard.write = () => Promise.reject(new Error('blocked')); });
    await page.locator(`${box} [data-export="copy"]`).click();
    await page.waitForFunction(b => document.querySelector(`${b} [role="status"]`).textContent === 'Copy unavailable. Use Download PNG.', box);
  }

  const visible = await page.evaluate(() => [document.title, document.body.textContent, ...[...document.querySelectorAll('option, optgroup')].map((o) => o.label)].join(' '));
  if (/\u2014|PL-[A-Z]|\bW-[A-Z]|DOMAIN_ERROR/.test(visible.replace(/import [^;]+;/g, ''))) throw new Error('Method codes or long dashes are visible on the page.');
  if (pageErrors.length) throw new Error('Browser runtime errors: ' + pageErrors.join(' | '));
  // Matched distinct pairs: owner-approved worked values at 10% incomplete pairs.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-tab="calculator"]').first().click();
  await page.locator('[data-mode="groups"]').click();
  for (const [id, params, want] of [['PL-TT-PAIRED-01', { 0: '0.4' }, [52, 58, 116]], ['PL-PROP-PAIRED-01', { 0: '0.08', 1: '0.2' }, [161, 179, 358]]]) {
    await page.locator('#method-select').selectOption(id);
    await page.locator('#pairing').selectOption('matched');
    for (const [i, v] of Object.entries(params)) { const f = page.locator('#dynamic-inputs input').nth(Number(i)); await f.fill(v); await f.dispatchEvent('change'); }
    await page.locator('#adj-r').evaluate(el => { el.value = '0.1'; el.dispatchEvent(new Event('change')); });
    const cards = await page.locator('#kpi-grid .kpi').allTextContents();
    const report = await page.locator('#report-preview').textContent();
    const code = await page.locator('#code-py').textContent();
    const ok = cards[0] === `Matched pairs to analyze${want[0]}` && cards[2] === `Matched pairs to recruit${want[1]}` && cards[3] === `People to recruit${want[2]}`
      && report.includes(`${want[1]} matched pairs (${want[2]} people)`) && report.includes('Matching can improve comparability') && code.includes('Matched pairs:') && !report.includes('\u2014');
    if (!ok) throw new Error(`matched pairs failed for ${id}: ${cards.join(' | ')}`);
    await page.locator('#pairing').selectOption('same');
    if ((await page.locator('#kpi-grid .kpi').allTextContents()).some(t => /Matched|People/.test(t))) throw new Error('same-person labels not restored');
  }
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  if (wide > 390) throw new Error(`matched view overflows: ${wide}`);
  if (pageErrors.length) throw new Error(pageErrors.join('; '));
  // Chi-square wording and goodness-of-fit effect from proportions.
  await page.locator('#method-select').selectOption('PL-CHI-GOF-01');
  await page.locator('#adj-r').evaluate(el => { el.value = '0'; el.dispatchEvent(new Event('change')); });
  const need = async want => { const t = await page.locator('#kpi-grid .kpi').first().textContent(); if (!t.endsWith(want)) throw new Error(`goodness of fit n: ${t}, wanted ${want}`); };
  await need('145');
  let text = await page.locator('#report-preview').textContent();
  if (!text.includes('alternative proportions 0.4, 0.4, 0.2') || /two-sided/i.test(text)) throw new Error('goodness of fit report (proportions)');
  await page.locator('#dynamic-inputs select').selectOption('w');
  const wInput = page.locator('#dynamic-inputs label').filter({ hasText: "Cohen's w" }).locator('input');
  await wInput.fill('0.3'); await wInput.dispatchEvent('change');
  await need('108');
  text = await page.locator('#report-preview').textContent();
  if (!text.includes('alternative distribution was not specified')) throw new Error('goodness of fit report (w)');
  await page.locator('#method-select').selectOption('PL-CHI-IND-01');
  await need('133');
  const { writeFile } = await import('node:fs/promises');
  await writeFile('/tmp/chi_ind.py', await page.locator('#code-py').textContent());
  console.log('matched pairs checks passed');
  console.log(JSON.stringify({
    result: 'PASS',
    browser: 'Chromium (Playwright)',
    checks: ['initial calculation', 'seven method switches including one-sample, Welch and McNemar', 'one-sample direction handling', 'Welch unequal-variance method selection', 'invalid alpha', 'invalid equal-proportion input and recovery', 'target power must exceed alpha', 'cluster adjustment explicitly excluded', 'attrition adjustment', 'invalid attrition', 'report content and achieved power', 'generated R/Python code display', 'Markdown export equality', 'curve PNG, CSV and copy fallback', '390px mobile layout', 'no uncaught page errors'],
    mobile: layout,
  }, null, 2));
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
  await rm(temp, { recursive: true, force: true });
}
