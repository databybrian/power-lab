import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { ENGINE_REGISTRY } from '../src/engine/index.js';
import { applyAttritionToAllocation } from '../src/engine/adjustments.js';
import { buildReferenceCode } from '../src/ui/reporting.js';

const adjustment = { m: 20, icc: 0.05, r: 0.15 };
const cases = [
  { id: 'PL-TT-ONE-01', params: { d: 0.5, alpha: 0.05, power: 0.8, alternative: 'two-sided' } },
  { id: 'PL-TT-WELCH-01', params: { meanDiff: 5, sd1: 10, sd2: 15, alpha: 0.05, power: 0.8, k: 1 } },
  { id: 'PL-PROP-PAIRED-01', params: { p12: 0.15, p21: 0.45, alpha: 0.05, power: 0.8, alternative: 'two-sided' } },
  { id: 'PL-TT-WELCH-01', params: { meanDiff: 5, sd1: 10, sd2: 15, alpha: 0.05, power: 0.8, k: 1.5 } },
  { id: 'PL-TT-ONE-01', params: { d: -0.5, alpha: 0.05, power: 0.8, alternative: 'less' } },
  { id: 'PL-TT-IND-01', params: { d: 0.5, alpha: 0.05, power: 0.8, k: 1, alternative: 'two-sided' } },
  { id: 'PL-TT-IND-01', params: { d: 0.5, alpha: 0.05, power: 0.8, k: 1.5, alternative: 'one-sided' } },
  { id: 'PL-TT-PAIRED-01', params: { d: 0.5, alpha: 0.05, power: 0.8, alternative: 'two-sided' } },
  { id: 'PL-TT-PAIRED-01', params: { d: 0.5, alpha: 0.05, power: 0.8, alternative: 'one-sided' } },
  { id: 'PL-ANOVA-1W-01', params: { f: 0.25, groups: 3, alpha: 0.05, power: 0.8 } },
  { id: 'PL-PROP-2-01', params: { p1: 0.3, p2: 0.5, alpha: 0.05, power: 0.8, k: 1.5, alternative: 'two-sided' } },
  { id: 'PL-PROP-2-01', params: { p1: 0.5, p2: 0.3, alpha: 0.05, power: 0.8, k: 1.5, alternative: 'one-sided' } },
  { id: 'PL-CHI-IND-01', params: { rows: 3, cols: 3, w: 0.3, alpha: 0.05, power: 0.8 } },
  { id: 'PL-CHI-GOF-01', params: { categories: 3, w: 0.258, alpha: 0.05, power: 0.8 } },
];

function engineParams(id, params) {
  if (id === 'PL-TT-PAIRED-01') return { dz: params.d, alpha: params.alpha, power: params.power, alternative: params.alternative };
  if (id === 'PL-PROP-2-01') return params;
  return params;
}
function parseResult(output, label) {
  const line = output.split(/\r?\n/).find((x) => x.includes('POWERLAB_RESULT|'));
  if (!line) throw new Error(label + ' did not emit POWERLAB_RESULT. Output:\n' + output);
  return line.slice(line.indexOf('POWERLAB_RESULT|') + 'POWERLAB_RESULT|'.length).trim().split('|').map(Number);
}
function near(actual, expected, label) {
  assert.ok(Math.abs(actual - expected) <= 1e-4, label + ': ' + actual + ' vs ' + expected);
}

const guardSample = ENGINE_REGISTRY['PL-TT-IND-01'].sampleSize({ d: 0.5, alpha: 0.05, power: 0.8, k: 1, alternative: 'two-sided' });
const guardedCode = buildReferenceCode({
  methodId: 'PL-TT-IND-01',
  params: { d: 0.5, alpha: 0.05, power: 0.8, k: 1, alternative: 'two-sided' },
  ss: guardSample,
  adjustments: { m: 20, icc: 0.05, r: 0.1 },
});
assert.ok(guardedCode.includes('Clustered-design reference code is not generated'), 'clustered-design code generation must be blocked');

const dir = await mkdtemp(resolve(tmpdir(), 'power-lab-codegen-'));
const results = [];
try {
  for (let i = 0; i < cases.length; i += 1) {
    const { id, params } = cases[i];
    const ss = ENGINE_REGISTRY[id].sampleSize(engineParams(id, params));
    const caseAdjustment = { m: 1, icc: 0, r: adjustment.r };
    const adj = applyAttritionToAllocation({ methodId: id, sampleSize: ss, attritionRate: caseAdjustment.r, groups: params.groups });
    const generated = buildReferenceCode({ methodId: id, params, ss, adjustments: caseAdjustment });
    const rHeader = generated.indexOf('## R (');
    const pyHeader = generated.indexOf('\n## Python (');
    assert.ok(rHeader >= 0 && pyHeader > rHeader, id + ': code sections missing');
    const rStart = generated.indexOf('\n', rHeader) + 1;
    const pyStart = generated.indexOf('\n', pyHeader + 1) + 1;
    const rPart = generated.slice(rStart, pyHeader);
    const pyPart = generated.slice(pyStart);
    const rPath = resolve(dir, 'case-' + i + '.R');
    const pyPath = resolve(dir, 'case-' + i + '.py');
    await writeFile(rPath, rPart, 'utf8');
    await writeFile(pyPath, pyPart, 'utf8');

    const rRun = spawnSync('Rscript', [rPath], { encoding: 'utf8' });
    if (rRun.status !== 0) throw new Error(id + ' generated R code failed:\n' + rRun.stdout + '\n' + rRun.stderr);
    const pyRun = spawnSync('python', [pyPath], { encoding: 'utf8' });
    if (pyRun.status !== 0) throw new Error(id + ' generated Python code failed:\n' + pyRun.stdout + '\n' + pyRun.stderr);

    const expectedN1 = ss.n1 ?? 0;
    const expectedN2 = ss.n2 ?? 0;
    const expectedN = ss.n ?? ss.nPairs ?? 0;
    const expectedPerGroup = ss.nPerGroup ?? 0;
    const expected = [ss.totalAnalyzable, ss.achievedPower, adj.nRecruit, expectedN1, expectedN2, expectedN, expectedPerGroup, adj.recruitmentAllocation.n1Recruit ?? 0, adj.recruitmentAllocation.n2Recruit ?? 0, adj.recruitmentAllocation.nPairsRecruit ?? 0, adj.recruitmentAllocation.nPerGroupRecruit ?? 0];
    for (const [label, output] of [['R', rRun.stdout], ['Python', pyRun.stdout]]) {
      const actual = parseResult(output, label + ' ' + id);
      assert.equal(actual[0], expected[0], label + ' base sample mismatch for ' + id);
      near(actual[1], expected[1], label + ' achieved power mismatch for ' + id);
      assert.equal(actual[2], expected[2], label + ' recruitment target mismatch for ' + id);
      for (let j = 3; j < expected.length; j += 1) assert.equal(actual[j], expected[j], label + ' allocation mismatch for ' + id + ' field ' + j);
    }
    results.push({ method: id, alternative: params.alternative ?? 'not-applicable', baseN: ss.totalAnalyzable, achievedPower: ss.achievedPower, recruitmentTarget: adj.step4OperationalParticipants });
  }
  console.log(JSON.stringify({ result: 'PASS', cases: results.length, results }, null, 2));
} finally {
  await rm(dir, { recursive: true, force: true });
}
