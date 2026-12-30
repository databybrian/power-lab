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
  await page.locator('#active-method-id').waitFor();
  if ((await page.locator('#active-method-id').textContent()).trim() !== 'PL-TT-IND-01') throw new Error('Default independent t-test did not calculate.');

  const methods = [
    ['PL-TT-PAIRED-01', 'Cohen\'s dz'],
    ['PL-ANOVA-1W-01', 'Cohen\'s f'],
    ['PL-PROP-2-01', 'Proportion p1'],
    ['PL-TT-IND-01', 'Cohen\'s d'],
  ];
  for (const [id, fieldText] of methods) {
    await page.locator('#method-select').selectOption(id);
    if ((await page.locator('#active-method-id').textContent()).trim() !== id) throw new Error('Method switch failed: ' + id);
    if (!(await page.locator('#dynamic-inputs').innerText()).includes(fieldText)) throw new Error('Expected inputs missing for ' + id);
    if (await page.locator('#error-banner').isVisible()) throw new Error('Unexpected calculation error for ' + id);
  }

  await page.locator('#method-select').selectOption('PL-TT-IND-01');
  const alpha = page.locator('label.field').filter({ hasText: 'Alpha (α)' }).locator('input');
  await alpha.fill('1');
  await alpha.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'visible' });
  if (!(await page.locator('#error-message').innerText()).includes('alpha')) throw new Error('Invalid alpha was not rejected.');
  await alpha.fill('0.05');
  await alpha.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'hidden' });

  await page.locator('#method-select').selectOption('PL-PROP-2-01');
  const p2 = page.locator('label.field').filter({ hasText: 'Proportion p2' }).locator('input');
  await p2.fill('0.3');
  await p2.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'visible' });
  if (!(await page.locator('#error-message').innerText()).includes('p1 and p2 must differ')) throw new Error('Equal proportions did not produce the expected validation error.');
  await p2.fill('0.5');
  await p2.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'hidden' });
  const targetPower = page.locator('label.field').filter({ hasText: 'Target power' }).locator('input');
  await targetPower.fill('0.05');
  await targetPower.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'visible' });
  if (!(await page.locator('#error-message').innerText()).includes('greater than alpha')) throw new Error('Target power at alpha was not rejected.');
  await targetPower.fill('0.8');
  await targetPower.dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'hidden' });

  await page.locator('#adj-m').fill('20');
  await page.locator('#adj-icc').fill('0.05');
  await page.locator('#adj-r').fill('0');
  await page.locator('#adj-r').dispatchEvent('change');
  if (await page.locator('#error-banner').isVisible()) throw new Error('Cluster-only adjustment failed.');
  if (!(await page.locator('#caveat-flags').innerText()).includes('W-CLUSTER-01')) throw new Error('Cluster caveat missing.');

  await page.locator('#adj-m').fill('1');
  await page.locator('#adj-icc').fill('0');
  await page.locator('#adj-r').fill('0.15');
  await page.locator('#adj-r').dispatchEvent('change');
  if (await page.locator('#error-banner').isVisible()) throw new Error('Attrition-only adjustment failed.');
  if (!(await page.locator('#caveat-flags').innerText()).includes('W-ATTRIT-01')) throw new Error('Attrition caveat missing.');

  await page.locator('#adj-m').fill('20');
  await page.locator('#adj-icc').fill('0.05');
  await page.locator('#adj-r').fill('0.15');
  await page.locator('#adj-r').dispatchEvent('change');
  if (await page.locator('#error-banner').isVisible()) throw new Error('Combined cluster and attrition adjustment failed.');
  if (!(await page.locator('#caveat-flags').innerText()).includes('W-CLUSTER-01')) throw new Error('Combined cluster caveat missing.');
  if (!(await page.locator('#caveat-flags').innerText()).includes('W-ATTRIT-01')) throw new Error('Combined attrition caveat missing.');

  await page.locator('#method-select').selectOption('PL-TT-PAIRED-01');
  await page.locator('#error-banner').waitFor({ state: 'visible' });
  if (!(await page.locator('#error-message').innerText()).includes('Cluster inflation is disabled for paired t-tests')) throw new Error('Unsupported clustered-pair adjustment was not blocked.');
  await page.locator('#adj-m').fill('1');
  await page.locator('#adj-icc').fill('0');
  await page.locator('#adj-r').fill('0.15');
  await page.locator('#adj-r').dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'hidden' });
  await page.locator('#method-select').selectOption('PL-PROP-2-01');

  await page.locator('#adj-icc').fill('1');
  await page.locator('#adj-icc').dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'visible' });
  if (!(await page.locator('#error-message').innerText()).includes('ICC')) throw new Error('Invalid ICC was not rejected.');

  await page.locator('#adj-icc').fill('0.05');
  await page.locator('#adj-r').fill('1');
  await page.locator('#adj-r').dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'visible' });
  if (!(await page.locator('#error-message').innerText()).includes('attritionRate')) throw new Error('Invalid attrition was not rejected.');

  await page.locator('#adj-r').fill('0.15');
  await page.locator('#adj-m').fill('1.5');
  await page.locator('#adj-m').dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'visible' });
  await page.locator('#adj-m').fill('1');
  await page.locator('#adj-icc').fill('0');
  await page.locator('#adj-r').fill('0');
  await page.locator('#adj-r').dispatchEvent('change');
  await page.locator('#error-banner').waitFor({ state: 'hidden' });

  await page.locator('#tab-report').click();
  const report = await page.locator('#report-preview').innerText();
  if (!report.includes('Base analyzable sample') || !report.includes('Recruitment target') || !report.includes('Achieved power at rounded base sample')) throw new Error('Report is missing sample-size, power or recruitment information.');
  const generatedCode = await page.locator('#code-preview').innerText();
  if (!generatedCode.includes('pwr::pwr.2p2n.test') || !generatedCode.includes('NormalIndPower') || generatedCode.includes('UNVERIFIED REFERENCE TEMPLATE')) throw new Error('Executable R/Python reference code was not generated.');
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

  if (pageErrors.length) throw new Error('Browser runtime errors: ' + pageErrors.join(' | '));
  console.log(JSON.stringify({
    result: 'PASS',
    browser: 'Chromium (Playwright)',
    checks: ['initial calculation', 'four method switches', 'invalid alpha', 'invalid equal-proportion input and recovery', 'target power must exceed alpha', 'cluster-only adjustment', 'attrition-only adjustment', 'combined cluster and attrition adjustments', 'invalid cluster size', 'invalid ICC', 'invalid attrition', 'unsupported clustered-pair adjustment blocked', 'report content and achieved power', 'generated R/Python code display', 'Markdown export equality', '390px mobile layout', 'no uncaught page errors'],
    mobile: layout,
  }, null, 2));
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
  await rm(temp, { recursive: true, force: true });
}
