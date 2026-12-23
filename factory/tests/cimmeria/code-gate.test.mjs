// The path and size gate for a code change (R4-02). Changes are built as raw and numstat records in the shape git writes,
// and the parsers are checked on real `git diff-tree` output from a temporary repository.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PROTECTED, gateChange, parseNumstat, parseRaw } from '../../cimmeria/code/change-gate.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';

const SHA = 'a'.repeat(40);
const ZERO = '0'.repeat(40);
const rawRec = (path, over = {}) => ({ status: 'M', path, oldMode: '100644', newMode: '100644', sha: SHA, ...over });
const numRec = (path, added = 1, deleted = 0) => ({ added, deleted, binary: false, paths: [path] });
const CAPS = { files: 10, lines: 300 };
const run = (raw, numstat = raw.map((r) => numRec(r.path)), caps = CAPS) => gateChange({ raw, numstat }, { caps });
const codes = (res) => res.stops.map((s) => s.code);

// One sample path per pattern. A pattern without a sample fails the test below, so an added pattern cannot pass unchecked.
const OWNER_SAMPLES = {
  '^factory/': 'factory/cimmeria/x.mjs',
  '^plugins/': 'plugins/a/b.md',
  '^\\.github/': '.github/workflows/ci.yml',
  '(^|/)\\.claude/': '.claude/settings.json',
  '(^|/)CLAUDE(\\.local)?\\.md$': 'CLAUDE.md',
  '(^|/)AGENTS(\\.override)?\\.md$': 'AGENTS.override.md',
};
const EXTRA_SAMPLES = {
  '^\\.agents/': '.agents/skills/a.md',
  '^\\.codex/': '.codex/config.toml',
  '^\\.opencode/': '.opencode/a.json',
  '(^|/)\\.mcp(\\.[^/]*)?\\.json(\\.example)?$': '.mcp.json',
  '^\\.templates/': '.templates/t.md',
  '^\\.coderabbit\\.yaml$': '.coderabbit.yaml',
  '^docs/agents/': 'docs/agents/domain.md',
  '^TESTING\\.md$': 'TESTING.md',
  '^tools/(ci-runners|docs-gen)/': 'tools/docs-gen/regen.py',
  '^tools/(build-lane|agent-skills|main-red)/': 'tools/build-lane/lane.ps1',
  '^tools/(test-live-db|live-db-schema-load)\\.sh$': 'tools/test-live-db.sh',
  '^package(-lock)?\\.json$': 'package.json',
  '^\\.nvmrc$': '.nvmrc',
  '^\\.config/': '.config/nextest.toml',
  '(^|/)\\.cargo/': '.cargo/config.toml',
  '(^|/)rust-toolchain(\\.toml)?$': 'rust-toolchain.toml',
  '(^|/)\\.gitattributes$': '.gitattributes',
  '^\\.gitmodules$': '.gitmodules',
  '(^|/)\\.?codecov\\.ya?ml$': 'codecov.yml',
  '(^|/)\\.?clippy\\.toml$': 'clippy.toml',
  '^db/scripts/': 'db/scripts/x.sql',
  '^external/': 'external/lib/a.c',
  '^game/': 'game/a.txt',
  '^releases?/': 'release/notes.md',
  '^tools/launcher-release/': 'tools/launcher-release/publish.sh',
  '^docker/': 'docker/Dockerfile',
  '^tools/container-smoke\\.sh$': 'tools/container-smoke.sh',
  '^\\.trivyignore$': '.trivyignore',
  '^crates/launcher[^/]*/desktop/tools/stage-helper\\.py$': 'crates/launcher/desktop/tools/stage-helper.py',
  '^crates/launcher[^/]*/(.+/)?examples/release_feed\\.rs$': 'crates/launcher/desktop/engine/examples/release_feed.rs',
};

test('the owner list and the extra list are the decided lists', () => {
  assert.deepEqual(PROTECTED.owner, Object.keys(OWNER_SAMPLES));
  assert.deepEqual(PROTECTED.extra, Object.keys(EXTRA_SAMPLES));
});

test('every owner pattern refuses its sample path', () => {
  for (const pattern of PROTECTED.owner) {
    const sample = OWNER_SAMPLES[pattern];
    assert.ok(sample, `no sample path for ${pattern}`);
    assert.ok(codes(run([rawRec(sample)])).includes('PROTECTED_PATH'), `${sample} is not refused`);
  }
});

test('every extra pattern refuses its sample path', () => {
  for (const pattern of PROTECTED.extra) {
    const sample = EXTRA_SAMPLES[pattern];
    assert.ok(sample, `no sample path for ${pattern}`);
    assert.ok(codes(run([rawRec(sample)])).includes('PROTECTED_PATH'), `${sample} is not refused`);
  }
});

test('the mixed-case and nested forms of the protected names are refused', () => {
  assert.deepEqual(codes(run([rawRec('Claude.md')])), ['PROTECTED_PATH']);
  assert.deepEqual(codes(run([rawRec('crates/x/.claude/a.json')])), ['PROTECTED_PATH']);
});

test('the other names and places of the toolchain, lint and coverage files are refused', () => {
  for (const p of ['rust-toolchain', '.clippy.toml', 'crates/x/clippy.toml', '.codecov.yml', 'crates/x/.cargo/config.toml']) {
    assert.deepEqual(codes(run([rawRec(p)])), ['PROTECTED_PATH'], p);
  }
});

test('near misses pass', () => {
  const near = ['crates/factory_x/a.rs', 'docs/CLAUDE-notes.md', 'tools/README.md', 'crates/x/package.json'];
  const res = run(near.map((p) => rawRec(p)));
  assert.equal(res.ok, true, JSON.stringify(res.stops));
});

test('docs/agents.md is refused by the AGENTS pattern, because the i flag makes that pattern match any case', () => {
  assert.deepEqual(codes(run([rawRec('docs/agents.md')])), ['PROTECTED_PATH']);
});

test('the six roots of the owner decision and one path from each extra group are refused', () => {
  const roots = ['factory/a.mjs', 'plugins/a.md', '.github/a.yml', '.claude/a.json', 'CLAUDE.md', 'AGENTS.md'];
  const groups = ['.agents/skills/a.md', 'docs/agents/domain.md', 'tools/docs-gen/regen.py', 'tools/build-lane/lane.ps1', 'db/scripts/x.sql'];
  for (const p of [...roots, ...groups]) assert.deepEqual(codes(run([rawRec(p)])), ['PROTECTED_PATH'], p);
});

test('the release and image-scan files are refused: each folder, a new file inside it, a rename out or in, and the neighbours pass', () => {
  const blocked = ['tools/launcher-release/new.sh', 'docker/new/x.txt', 'tools/container-smoke.sh', '.trivyignore', 'crates/launcher/desktop/tools/stage-helper.py', 'crates/launcher/desktop/engine/examples/release_feed.rs'];
  for (const p of blocked) assert.deepEqual(codes(run([rawRec(p, { status: 'A', oldMode: '000000' })])), ['PROTECTED_PATH'], p);
  const outOf = [rawRec('tools/launcher-release/publish.sh', { status: 'D', newMode: '000000', sha: ZERO }), rawRec('tools/publish.sh', { status: 'A', oldMode: '000000' })];
  assert.ok(codes(run(outOf)).includes('PROTECTED_PATH'));
  const into = [rawRec('tools/x.sh', { status: 'D', newMode: '000000', sha: ZERO }), rawRec('docker/x.sh', { status: 'A', oldMode: '000000' })];
  assert.ok(codes(run(into)).includes('PROTECTED_PATH'));
  const near = ['tools/other.sh', 'tools/container-smoke-old.sh', 'docker-notes.md', 'crates/launcher/desktop/engine/examples/other.rs', 'crates/launcher/desktop/tools/stage-helper-old.py', 'crates/launcher/desktop/engine/src/release_feed.rs'];
  const res = run(near.map((p) => rawRec(p)));
  assert.equal(res.ok, true, JSON.stringify(res.stops));
});

test('a protected file moved to a safe path is refused as raw D and A records, and the reverse', () => {
  const out = [rawRec('factory/cimmeria/x.mjs', { status: 'D', newMode: '000000', sha: ZERO }), rawRec('docs/x.mjs', { status: 'A', oldMode: '000000' })];
  assert.ok(codes(run(out)).includes('PROTECTED_PATH'));
  const back = [rawRec('docs/x.mjs', { status: 'D', newMode: '000000', sha: ZERO }), rawRec('factory/cimmeria/x.mjs', { status: 'A', oldMode: '000000' })];
  assert.ok(codes(run(back)).includes('PROTECTED_PATH'));
});

test('each file mode case is refused, and an unchanged 100755 file passes', () => {
  assert.deepEqual(codes(run([rawRec('docs/link', { status: 'A', newMode: '120000' })])), ['FILE_MODE']);
  assert.deepEqual(codes(run([rawRec('docs/sub', { status: 'A', newMode: '160000' })])), ['FILE_MODE']);
  assert.deepEqual(codes(run([rawRec('docs/a.md', { status: 'T' })])), ['FILE_MODE']);
  assert.deepEqual(codes(run([rawRec('docs/a.md', { oldMode: '100644', newMode: '100755' })])), ['FILE_MODE']);
  assert.deepEqual(codes(run([rawRec('scripts/new.sh', { status: 'A', oldMode: '000000', newMode: '100755' })])), ['FILE_MODE']);
  assert.equal(run([rawRec('scripts/run.sh', { oldMode: '100755', newMode: '100755' })]).ok, true);
  const gone = { status: 'D', newMode: '000000', sha: ZERO };
  assert.deepEqual(codes(run([rawRec('docs/link', { ...gone, oldMode: '120000' })])), ['FILE_MODE']);
  assert.deepEqual(codes(run([rawRec('docs/sub', { ...gone, oldMode: '160000' })])), ['FILE_MODE']);
  assert.deepEqual(codes(run([rawRec('docs/a.md', { oldMode: '100664' })])), ['FILE_MODE']);
  assert.deepEqual(codes(run([rawRec('docs/a.md', { newMode: '100664' })])), ['FILE_MODE']);
});

test('the bad path rules refuse each shape, and a protected bad path gives both stops', () => {
  for (const p of ['/abs.md', 'docs\\a.md', 'docs/a:b.md', 'docs/a\u0001.md', 'docs/a/../b.md', 'docs/.GIT/x', 'docs/a./b', 'docs/x /b.md']) {
    assert.deepEqual(codes(run([rawRec(p)])), ['BAD_PATH'], p);
  }
  assert.deepEqual(codes(run([rawRec('factory/a:b.mjs')])), ['BAD_PATH', 'PROTECTED_PATH']);
});

test('Windows short names, non-ASCII, reserved characters and device names are bad paths', () => {
  const bad = [
    'CLAUDE~1/settings.json', 'GITHUB~1/workflows/a.yml', '.cla\u200cude/settings.json', 'doc\u017f/agents/x',
    'docs/\u202ea.md', '\ufeffa.md', 'docs/\ufffd.md', 'docs/a\nb.md', 'docs/what?.md', 'docs/NUL', 'docs/con.txt',
    'docs//agents/x',
  ];
  for (const p of bad) assert.deepEqual(codes(run([rawRec(p)])), ['BAD_PATH'], JSON.stringify(p));
  const good = ['docs/console.md', 'docs/auxiliary/a.md', 'docs/a b.md', 'docs/a~.md'];
  const res = run(good.map((p) => rawRec(p)));
  assert.equal(res.ok, true, JSON.stringify(res.stops));
});

test('caps are required, whole and complete', () => {
  const change = { raw: [rawRec('docs/a.md')], numstat: [numRec('docs/a.md')] };
  assert.throws(() => gateChange(change), /caps/);
  for (const options of [{}, { caps: {} }, { caps: { files: 10 } }, { caps: { lines: 300 } }]) {
    assert.throws(() => gateChange(change, options), /caps/, JSON.stringify(options));
  }
});

test('a numstat that does not name the raw paths throws', () => {
  const raw = [rawRec('docs/a.md')];
  assert.throws(() => run(raw, []), /same paths/);
  assert.throws(() => run(raw, [numRec('docs/b.md')]), /same paths/);
  assert.throws(() => run(raw, [numRec('docs/a.md'), numRec('docs/b.md')]), /same paths/);
});

test('both parsers refuse cut-off output and accept empty output', () => {
  assert.throws(() => parseRaw(`:100644 100644 ${SHA} ${SHA} M\0a.md`), /end in NUL/);
  assert.throws(() => parseNumstat('1\t0\ta.md'), /end in NUL/);
  assert.deepEqual(parseRaw(''), []);
  assert.deepEqual(parseNumstat(''), []);
});

test('a numstat path keeps a newline or a line separator, and binary means - in both columns', () => {
  for (const path of ['docs/a\nb.md', 'docs/a\u2028b.md']) {
    assert.deepEqual(parseNumstat(`1\t0\t${path}\0`)[0].paths, [path]);
  }
  assert.throws(() => parseNumstat('5\t-\ta\0'), /unreadable/);
  assert.throws(() => parseNumstat('-\t5\ta\0'), /unreadable/);
  assert.deepEqual(parseNumstat('-\t-\ta\0'), [{ added: 0, deleted: 0, binary: true, paths: ['a'] }]);
});

test('binary, empty, too many files and too many lines are refused', () => {
  const logo = rawRec('docs/logo.png', { status: 'A' });
  assert.deepEqual(codes(run([logo], [{ added: 0, deleted: 0, binary: true, paths: ['docs/logo.png'] }])), ['BINARY_FILE']);
  assert.deepEqual(codes(run([])), ['EMPTY_CHANGE']);
  const many = Array.from({ length: 11 }, (_, i) => rawRec(`docs/f${i}.md`, { status: 'A' }));
  assert.deepEqual(codes(run(many)), ['TOO_LARGE']);
  assert.equal(run(many.slice(0, 10)).ok, true);
  assert.equal(run([rawRec('docs/a.md')], [numRec('docs/a.md', 300, 0)]).ok, true);
  assert.deepEqual(codes(run([rawRec('docs/a.md')], [numRec('docs/a.md', 301, 0)])), ['TOO_LARGE']);
});

test('a 400-line file renamed with two changed lines passes a cap of 300', () => {
  // Without renames the raw diff shows a D and an A; the numstat record is one rename with 2 added and 2 deleted lines.
  const raw = [rawRec('docs/old.md', { status: 'D', newMode: '000000', sha: ZERO }), rawRec('docs/new.md', { status: 'A', oldMode: '000000' })];
  const numstat = parseNumstat('2\t2\t\0docs/old.md\0docs/new.md\0');
  const res = run(raw, numstat, { files: 10, lines: 300 });
  assert.equal(res.ok, true, JSON.stringify(res.stops));
  assert.equal(res.lines, 4);
  assert.equal(res.files, 1);
});

test('sensitive paths are allowed and listed, sorted', () => {
  const res = run([rawRec('db/resources/x.sql'), rawRec('crates/auth/src/lib.rs'), rawRec('Cargo.lock')]);
  assert.equal(res.ok, true, JSON.stringify(res.stops));
  assert.deepEqual(res.sensitive, ['Cargo.lock', 'crates/auth/src/lib.rs', 'db/resources/x.sql']);
  const allowed = ['.markdownlint-cli2.yaml', 'crates/launcher/desktop/engine/src/lib.rs', 'tools/other.sh'];
  const listed = run(allowed.map((p) => rawRec(p)));
  assert.equal(listed.ok, true, JSON.stringify(listed.stops));
  assert.deepEqual(listed.sensitive, allowed);
});

test('parseRaw refuses an unreadable record, another status and a short sha', () => {
  assert.throws(() => parseRaw(`:100644 100644 ${SHA} ${SHA} R100\0a.md\0b.md\0`), /unexpected raw status/);
  assert.throws(() => parseRaw(`:100644 100644 abc ${SHA} M\0a.md\0`), /40 hex/);
  assert.throws(() => parseRaw('not a record\0a.md\0'), /unreadable/);
});

test('parseRaw and parseNumstat read real git output', () => {
  const dir = mkdtempSync(join(tmpdir(), 'r4-02-gate-'));
  const git = (args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 24 });
  try {
    git(['init', '-q']);
    git(['config', 'user.email', 'gate@example.invalid']);
    git(['config', 'user.name', 'Gate Test']);
    git(['config', 'commit.gpgsign', 'false']);
    const body = Array.from({ length: 400 }, (_, i) => `line ${i}`);
    writeFileSync(join(dir, 'old.md'), `${body.join('\n')}\n`);
    writeFileSync(join(dir, 'drop.txt'), 'gone\n');
    writeFileSync(join(dir, 'logo.bin'), Buffer.from([0, 1, 2, 3]));
    git(['add', '-A']);
    git(['commit', '-q', '-m', 'base']);
    git(['mv', 'old.md', 'new.md']);
    body[5] = 'changed five';
    body[300] = 'changed three hundred';
    writeFileSync(join(dir, 'new.md'), `${body.join('\n')}\n`);
    git(['rm', '-q', 'drop.txt']);
    writeFileSync(join(dir, 'logo.bin'), Buffer.from([0, 9, 9]));
    git(['add', '-A']);
    git(['commit', '-q', '-m', 'change']);

    const raw = parseRaw(git(['diff-tree', '-r', '--raw', '-z', '--no-renames', '--no-abbrev', 'HEAD~1', 'HEAD']));
    assert.deepEqual(
      raw.map((r) => [r.status, r.path]),
      [
        ['D', 'drop.txt'],
        ['M', 'logo.bin'],
        ['A', 'new.md'],
        ['D', 'old.md'],
      ],
    );
    assert.equal(raw[2].sha, git(['rev-parse', 'HEAD:new.md']).trim());
    assert.equal(raw[0].sha, ZERO);

    const numstat = parseNumstat(git(['diff-tree', '-r', '--numstat', '-z', '-M', 'HEAD~1', 'HEAD']));
    assert.deepEqual(
      numstat.find((n) => n.paths.length === 2),
      { added: 2, deleted: 2, binary: false, paths: ['old.md', 'new.md'] },
    );
    assert.deepEqual(
      numstat.find((n) => n.paths[0] === 'logo.bin'),
      { added: 0, deleted: 0, binary: true, paths: ['logo.bin'] },
    );
    assert.deepEqual(
      numstat.find((n) => n.paths[0] === 'drop.txt'),
      { added: 0, deleted: 1, binary: false, paths: ['drop.txt'] },
    );
    assert.deepEqual(codes(gateChange({ raw, numstat }, { caps: CAPS })), ['BINARY_FILE']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('lane.json sets the build caps to null, so no change is refused for its size', () => {
  const lane = JSON.parse(readFileSync(new URL('../../cimmeria/code/lane.json', import.meta.url), 'utf8'));
  assert.deepEqual({ files: lane.caps.files, lines: lane.caps.lines }, { files: null, lines: null });
});

test('null caps are no limit: a large change passes the gate, and a number still caps its own count', () => {
  const nullCaps = { files: null, lines: null };
  const many = Array.from({ length: 200 }, (_, i) => rawRec(`docs/f${i}.md`, { status: 'A' }));
  assert.equal(run(many, undefined, nullCaps).ok, true);
  assert.equal(run([rawRec('docs/a.md')], [numRec('docs/a.md', 90000, 0)], nullCaps).ok, true);
  assert.deepEqual(codes(run(many, undefined, { files: null, lines: 100 })), ['TOO_LARGE']);
  assert.deepEqual(codes(run(many, undefined, { files: 10, lines: null })), ['TOO_LARGE']);
});

test('the lane caps let a large change pass the gate, so a revert to numbers fails here', () => {
  const many = Array.from({ length: 50 }, (_, i) => rawRec(`docs/f${i}.md`, { status: 'A' }));
  const numstat = many.map((r) => numRec(r.path, 400, 0));
  assert.equal(gateChange({ raw: many, numstat }, { caps: LANE.caps }).ok, true);
});

test('a partial or non-integer null mix is still refused', () => {
  const change = { raw: [rawRec('docs/a.md')], numstat: [numRec('docs/a.md')] };
  for (const caps of [{ files: null }, { files: null, lines: '5' }, { files: -1, lines: null }]) {
    assert.throws(() => gateChange(change, { caps }), /caps/, JSON.stringify(caps));
  }
});
