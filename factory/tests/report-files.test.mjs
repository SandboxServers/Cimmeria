import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadPath, readLoad, reportOutputs, writeReportFiles, insideRepo, appendSummary, REPORT_FILES, DEFAULT_LOAD_CSV } from '../lib/report-files.mjs';
import { parseLoad } from '../lib/metrics.mjs';

const ROOT = process.cwd();
const LOAD = `time,ram_gb,active,cpu,gpu
2026-12-15T10:00:00Z,8,0,10,20
2026-12-15T11:00:00Z,4,2,50,60
`;

test('the load file path: --load first, then CIM_RUNNER_LOAD_CSV, then the runner default', () => {
  assert.equal(loadPath('/x/load.csv', { CIM_RUNNER_LOAD_CSV: '/env.csv' }), '/x/load.csv');
  assert.equal(loadPath(true, { CIM_RUNNER_LOAD_CSV: '/env.csv' }), '/env.csv', 'a bare --load flag is not a path');
  assert.equal(loadPath(undefined, { CIM_RUNNER_LOAD_CSV: '/env.csv' }), '/env.csv');
  assert.equal(loadPath(undefined, {}), DEFAULT_LOAD_CSV);
  assert.equal(DEFAULT_LOAD_CSV, 'C:\\actions-runner\\metrics\\load.csv');
});

test('a missing load file is read as missing, and reports do not fail', () => {
  const parsed = readLoad('/no/such/load.csv', () => { throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); });
  assert.equal(parsed.ok, false);
  assert.match(parsed.error, /^missing/);
});

test('a present load file is read and parsed', () => {
  const parsed = readLoad('/load.csv', () => LOAD);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.rows.length, 2);
});

test('the report outputs carry the run figures, the work package and the runner-load sections, with no load file', () => {
  const { md, json } = reportOutputs([], { load: null });
  assert.match(md, /## Work package size/);
  assert.match(md, /## Runner load/);
  assert.match(md, /No load data: no load file given/);
  assert.ok(!/undefined|NaN/.test(md));
  const parsed = JSON.parse(json);
  assert.ok(parsed.lifecycle, 'the JSON carries the lifecycle figures');
  assert.deepEqual(parsed.lifecycle.work, []);
});

test('the report outputs include the load summary when a load file is given', () => {
  const { md } = reportOutputs([], { load: parseLoad(LOAD) });
  assert.match(md, /## Runner load/);
  assert.match(md, /Active jobs, mean \/ p95 \/ max \| 1 \/ 2 \/ 2/);
});

test('--out writes exactly the two report files into a directory outside the repository', () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'metrics-out-')), 'nested');
  const outputs = reportOutputs([], { load: null });
  const written = writeReportFiles(dir, outputs, { root: ROOT, isIgnored: () => false });
  assert.deepEqual(readdirSync(dir).sort(), [REPORT_FILES.json, REPORT_FILES.md].sort());
  assert.equal(readFileSync(join(dir, REPORT_FILES.md), 'utf8'), outputs.md);
  assert.equal(readFileSync(join(dir, REPORT_FILES.json), 'utf8'), outputs.json);
  assert.deepEqual(written, [join(dir, REPORT_FILES.md), join(dir, REPORT_FILES.json)]);
});

test('--out refuses a directory inside the repository unless both files are git-ignored', () => {
  const root = mkdtempSync(join(tmpdir(), 'fake-repo-'));
  const outputs = reportOutputs([], { load: null });
  const dir = join(root, 'reports');
  assert.throws(() => writeReportFiles(dir, outputs, { root, isIgnored: () => false }), /inside the repository and not git-ignored/);
  assert.ok(!existsSync(dir), 'nothing was written');
  assert.throws(() => writeReportFiles(dir, outputs, { root, isIgnored: (p) => p.endsWith(REPORT_FILES.md) }), /not git-ignored/);
  writeReportFiles(dir, outputs, { root, isIgnored: () => true });
  assert.deepEqual(readdirSync(dir).sort(), [REPORT_FILES.json, REPORT_FILES.md].sort());
});

test('insideRepo tells a path under the root from one outside it', () => {
  assert.equal(insideRepo(join(ROOT, 'out'), ROOT), true);
  assert.equal(insideRepo(ROOT, ROOT), true);
  assert.equal(insideRepo(join(tmpdir(), 'x'), ROOT), false);
  assert.equal(insideRepo(join(ROOT, '..', 'sibling'), ROOT), false);
});

test('--summary appends the markdown to GITHUB_STEP_SUMMARY, and does nothing when it is unset', () => {
  assert.equal(appendSummary('# x', {}), false);
  const file = join(mkdtempSync(join(tmpdir(), 'summary-')), 'summary.md');
  writeFileSync(file, '# earlier step\n');
  assert.equal(appendSummary('# Factory scorecard report', { GITHUB_STEP_SUMMARY: file }), true);
  const text = readFileSync(file, 'utf8');
  assert.match(text, /^# earlier step\n# Factory scorecard report\n$/);
});
