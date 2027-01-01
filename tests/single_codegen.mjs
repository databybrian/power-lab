// Runs the generated one-group R and Python files and compares n with the calculator.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { singleCode } from '../src/ui/single-code.js';
import { singleSampleSize } from '../src/engine/methods/single.js';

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
