// Runs the generated two-round R and Python files and compares them with the calculator.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { roundsCode } from '../src/ui/rounds-code.js';
import { roundsPlan } from '../src/engine/methods/rounds.js';

const langs = [['py', 'python3'], ['r', 'Rscript']].filter(([, cmd]) => {
  try { execFileSync(cmd, ['--version'], { stdio: 'ignore' }); return true; } catch { console.log(`SKIPPED: ${cmd} not found`); return false; }
});
if (process.env.CI) assert.equal(langs.length, 2, 'CI must run both languages');
const dir = mkdtempSync(join(tmpdir(), 'rounds-'));
const base = { alpha: 0.05, power: 0.8, r1: 0.1, r2: 0.2, n1: 1070, n2: 1420, cluster: { m: 30, icc: 0.05, cv: 0 } };
const counts = [{ schools: 18, classes: 36, students: 1070 }, { schools: 25, classes: 47, students: 1420 }];
for (const stages of [1, 2]) for (const outcome of ['prop', 'mean']) for (const mode of ['size', 'power', 'mde']) {
  const staged = stages === 1 ? {} : { cluster: null, two: { m: 30, k: 2, icc1: 0.05, icc2: 0.03 }, counts, n1: 1070, n2: 1420 };
  const x = { ...base, ...staged, outcome, mode, ...(outcome === 'prop' ? { p1: 0.4, p2: 0.5 } : { change: 0.3, sd: 2 }) };
  const plan = roundsPlan(x);
  const want = mode === 'size' ? [plan.rounds[0].analyze, plan.rounds[0].approach, plan.rounds[1].approach, ...(x.two ? plan.rounds.map(r => r.schools) : [])]
    : [mode === 'power' ? plan.achieved : outcome === 'prop' ? plan.rise : plan.change];
  for (const [lang, cmd] of langs) {
    const file = join(dir, `${stages}-${outcome}-${mode}.${lang}`);
    writeFileSync(file, roundsCode(outcome, x)[lang]);
    const got = execFileSync(cmd, [file], { encoding: 'utf8' }).match(/RESULT([^\n]*)/)[1].trim().split(/\s+/).map(Number);
    got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-4, `${stages}-stage ${outcome} ${mode} ${lang}: ${v} against ${want[i]}`));
    console.log(`${stages}-stage ${outcome} ${mode} ${lang}: ${got.join(' ')}`);
  }
}
