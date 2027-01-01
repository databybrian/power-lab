// Runs the generated one-group R and Python files and compares n with the calculator.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { singleCode } from '../src/ui/single-code.js';
import { singleSampleSize } from '../src/engine/methods/single.js';
import { planDesign } from '../src/engine/sampling/design.js';

const cases = { mean: { sd: 2, margin: 0.5 }, prop: { p: 0.3, margin: 0.05 }, bench: { p0: 0.5, p1: 0.6, power: 0.8 } };
const langs = [['py', 'python3'], ['r', 'Rscript']].filter(([, cmd]) => {
  try { execFileSync(cmd, ['--version'], { stdio: 'ignore' }); return true; } catch { console.log(`SKIPPED: ${cmd} not found`); return false; }
});
if (process.env.CI) assert.equal(langs.length, 2, 'CI must run both languages');
const dir = mkdtempSync(join(tmpdir(), 'single-'));
for (const [id, inputs] of Object.entries(cases)) {
  const x = { alpha: 0.05, ...inputs }, want = singleSampleSize(id, x).n;
  for (const [lang, cmd] of langs) {
    const file = join(dir, `${id}.${lang}`);
    writeFileSync(file, singleCode(id, id, x)[lang]);
    const out = execFileSync(cmd, [file], { encoding: 'utf8' });
    const got = Number(out.match(/(?:RESULT|\[1\])\s+(\d+)/)[1]);
    assert.equal(got, want, `${id} ${lang}`);
    console.log(`${id} ${lang}: ${got}`);
  }
}
const strata = [[4000, .5], [3000, .4], [2000, .45], [1000, .3]].map(([size, sd], i) => ({ name: `S${i + 1}`, size, sd }));
const designs = [
  { cluster: { m: 20, icc: 0.05, cv: 0 }, N: null, strata: null, r: 0.1 },
  { cluster: { m: 20, icc: 0.05, cv: 0.4 }, N: 2000, strata: null, r: 0.1 },
  { cluster: { m: 25, icc: 0.02, cv: 0 }, N: 10000, strata, method: 'neyman', r: 0.05 },
  { cluster: null, N: null, strata, method: 'proportional', r: 0 }
];
const x = { alpha: 0.05, p: 0.5, margin: 0.05 };
for (const [i, d] of designs.entries()) {
  const plan = planDesign(singleSampleSize('prop', x).n, d);
  for (const [lang, cmd] of langs) {
    const file = join(dir, `design${i}.${lang}`);
    writeFileSync(file, singleCode('prop', 'prop', x, d)[lang]);
    const got = execFileSync(cmd, [file], { encoding: 'utf8' }).match(/PLAN\s+(\d+)\s+(\d+)\s+(\d+)/).slice(1).map(Number);
    assert.deepEqual(got, [plan.analyze, plan.approach, plan.clusters], `design ${i} ${lang}`);
    console.log(`design ${i} ${lang}: ${got.join(' ')}`);
  }
}
