// Checkpoint pointers and resolve pass (#91, part 2b-i): the apply job posts the bot's pointer for a kept checkpoint,
// and the resolve pass reads pointers back. Every request is recorded, so a test can say exactly what was written.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildManifest, pointerComment, CHECKPOINT_MARKER } from '../lib/checkpoint.mjs';
import { supersededBody } from '../lib/checkpoint-resolve.mjs';
import { checkpointDir, expiryOf, loadCheckpointDir, postPointer, resolveForSubject } from '../lib/checkpoint-gh.mjs';

const REAL = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const BOT = 'factory-bot[bot]';
const AGENT = 'cpp-implementer';
const ARTIFACT = `factory-${AGENT}-checkpoint`;
const SUBJECT = { type: 'issue', number: 91 };
const CONTRACT = { brief: { id: 91, sha256: 'a'.repeat(64) }, plan: null, amendments: [] };
const tmp = (name) => mkdtempSync(join(tmpdir(), name));

function manifestFor(runId, extra = {}) {
  return buildManifest({
    runId, agent: AGENT, hop: 1, round: 0, subject: SUBJECT, baseSha: 'b'.repeat(40), tipSha: 'c'.repeat(40),
    branch: 'factory/issue-91', commits: [], files: [], contract: CONTRACT, status: 'interrupted', progress: 'stopped',
    bundleSha256: 'd'.repeat(64), patchSha256: null, ...extra,
  });
}

/** A fake GitHub client: records every call, answers the reads the code makes, and applies comment writes to its state. */
function fakeGh(comments = []) {
  const state = { comments: [...comments], calls: [], ids: 5000, clock: 0 };
  const stamp = () => new Date(Date.UTC(2026, 11, 16) + (++state.clock) * 1000).toISOString();
  return {
    state,
    async req(method, path, body) {
      state.calls.push({ method, path, body });
      if (method === 'POST' && path.endsWith('/comments')) {
        const c = { id: ++state.ids, body: body.body, user: { login: BOT, type: 'Bot' }, created_at: stamp() };
        state.comments.push(c);
        return c;
      }
      if (method === 'PATCH') {
        const c = state.comments.find((x) => x.id === Number(path.split('/').pop()));
        c.body = body.body;
        return c;
      }
      if (method === 'GET' && /\/issues\/\d+$/.test(path)) {
        return { state: 'open', title: 't', user: { login: 'h' }, labels: [{ name: 'spec:approved' }], body: '' };
      }
      throw new Error(`unexpected ${method} ${path}`);
    },
    async paged(path) {
      state.calls.push({ method: 'GET', path });
      return state.comments.map((c) => ({ ...c }));
    },
  };
}

const botPointer = (id, runId, createdAt = '2026-12-01T00:00:00Z') => ({
  id, body: pointerComment({ runId, artifact: ARTIFACT, integrity: 'e'.repeat(64), expires: '2099-01-01' }),
  user: { login: BOT, type: 'Bot' }, created_at: createdAt,
});

const writesOf = (gh) => gh.state.calls.filter((c) => c.method !== 'GET');

test('checkpointDir gives each run its own directory, and refuses a run id or artifact name that is not a plain path', () => {
  const dir = tmp('ckpt-art-');
  assert.equal(checkpointDir(dir, '101', ARTIFACT), join(dir, '101', ARTIFACT));
  assert.notEqual(checkpointDir(dir, '101', ARTIFACT), checkpointDir(dir, '102', ARTIFACT), 'same artifact name, different runs');
  for (const bad of ['../x', 'a/b', 'a\\b', '..', 'a..b', '', '.hidden', 'x'.repeat(200), null]) {
    assert.equal(checkpointDir(dir, '101', bad), null, `artifact ${JSON.stringify(bad)} refused`);
  }
  for (const bad of ['', '1/2', '../1', 'abc', '1 2', '1'.repeat(21), null]) {
    assert.equal(checkpointDir(dir, bad, ARTIFACT), null, `run ${JSON.stringify(bad)} refused`);
  }
});

test('loadCheckpointDir downloads into the run\'s own directory once, and uses it from then on', () => {
  const dir = tmp('ckpt-load-');
  const calls = [];
  const download = (runId, artifact, target) => {
    calls.push(target);
    if (runId !== '101') return false;
    mkdirSync(target, { recursive: true });
    writeFileSync(join(target, 'manifest.json'), '{}');
    return true;
  };
  assert.equal(loadCheckpointDir(dir, { runId: '102', artifact: ARTIFACT }, download), null, 'a failed download is no artifact');
  assert.equal(loadCheckpointDir(dir, { runId: '101', artifact: ARTIFACT }, download), join(dir, '101', ARTIFACT));
  assert.equal(loadCheckpointDir(dir, { runId: '101', artifact: ARTIFACT }, download), join(dir, '101', ARTIFACT));
  assert.equal(loadCheckpointDir(dir, { runId: '101', artifact: ARTIFACT }), join(dir, '101', ARTIFACT), 'no download needed');
  assert.deepEqual(calls, [join(dir, '102', ARTIFACT), join(dir, '101', ARTIFACT)]);
  assert.equal(loadCheckpointDir(dir, { runId: '103', artifact: ARTIFACT }), null, 'no download, nothing there');
});

const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const BASE = 'b'.repeat(40);
const TIP = 'c'.repeat(40);

/** A sealed checkpoint for one run, with the bundle bytes its manifest hashes, as the artifact directory holds them. */
function artifactFor(runId, { truncated = false } = {}) {
  const bundle = Buffer.from(`bundle of run ${runId}`);
  const manifest = buildManifest({
    runId, agent: AGENT, hop: 1, round: 0, subject: SUBJECT, baseSha: BASE, tipSha: TIP,
    branch: 'factory/issue-91', commits: [], files: [], contract: CONTRACT, status: 'interrupted', progress: 'stopped',
    bundleSha256: sha256(bundle), patchSha256: null, truncated,
  });
  return { manifest, bundle };
}

/** Git answers for the resolver's checks, as if the bundle were valid, based on the default branch and at its tip. */
const fakeDeps = () => ({
  defaultRef: 'origin/main',
  isAncestor: () => true,
  verifyBundle: () => null,
  bundleHeader: () => ({ prerequisites: [BASE], refs: [{ ref: 'refs/heads/factory/issue-91', sha: TIP }] }),
  fetchBundle: () => ({ sha: TIP, ref: null }),
  commitChanges: () => ({ entries: [], text: '' }),
  applyCheck: () => null,
  dropRef: () => {},
});

test('two runs with the same artifact name each read their own directory, through the download path', async () => {
  const artifactsDir = tmp('ckpt-two-');
  const stored = { 102: artifactFor('102', { truncated: true }), 101: artifactFor('101') };
  const downloads = [];
  const download = (runId, artifact, dir) => {
    downloads.push(dir);
    const a = stored[runId];
    if (!a) return false;
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(a.manifest));
    writeFileSync(join(dir, 'branch.bundle'), a.bundle);
    return true;
  };
  const pointer = (id, runId, integrity, createdAt) => ({
    id, body: pointerComment({ runId, artifact: ARTIFACT, integrity, expires: '2099-01-01' }),
    user: { login: BOT, type: 'Bot' }, created_at: createdAt,
  });
  const gh = fakeGh([
    pointer(8101, '101', stored[101].manifest.integrity, '2026-12-01T00:00:00Z'),
    pointer(8102, '102', stored[102].manifest.integrity, '2026-12-02T00:00:00Z'),
  ]);
  const args = { gh, subject: SUBJECT, artifactsDir, deps: fakeDeps(), defaultTip: BASE, bot: BOT, download };
  const r = await resolveForSubject(args);
  // The newest is refused as truncated, which only holds if its own manifest was read. The older one is then read from
  // its own directory: it gets past the truncation check and is refused at the contract step, which needs a live brief.
  assert.equal(r.chosen, null);
  assert.deepEqual(r.skipped.map((s) => [s.run, s.step]), [['102', 'truncated'], ['101', 'contract']], JSON.stringify(r.skipped));
  assert.deepEqual(downloads, [join(artifactsDir, '102', ARTIFACT), join(artifactsDir, '101', ARTIFACT)]);
  // A second resolve uses the directories it already has: nothing is downloaded again, and nothing is written.
  await resolveForSubject(args);
  assert.equal(downloads.length, 2);
  assert.deepEqual(writesOf(gh), []);
});

test('postPointer posts one bot pointer for a kept checkpoint and writes nothing else', async () => {
  const gh = fakeGh();
  const m = manifestFor('101');
  const r = await postPointer({ gh, subject: SUBJECT, manifest: m, agent: AGENT, artifact: ARTIFACT, runId: '101', bot: BOT });
  assert.equal(r.posted, true);
  assert.deepEqual(r.superseded, []);
  assert.deepEqual(gh.state.calls.map((c) => c.method), ['GET', 'POST', 'GET'], 'read, one comment, read');
  const [post] = writesOf(gh);
  assert.equal(post.path, '/repos/{repo}/issues/91/comments');
  assert.match(post.body.body, new RegExp(`^<!-- cimmeria-factory:checkpoint run=101 artifact=${ARTIFACT} integrity=${m.integrity} -->`));
  assert.ok(post.body.body.includes(`expires ${expiryOf(m.created_at)}.`));
  assert.ok(!post.body.body.includes('truncated'), 'an untruncated checkpoint says nothing of truncation');
});

test('postPointer is idempotent: a run that already has a bot pointer gets no second one', async () => {
  const gh = fakeGh();
  const m = manifestFor('101');
  await postPointer({ gh, subject: SUBJECT, manifest: m, agent: AGENT, artifact: ARTIFACT, runId: '101', bot: BOT });
  gh.state.calls.length = 0;
  const again = await postPointer({ gh, subject: SUBJECT, manifest: m, agent: AGENT, artifact: ARTIFACT, runId: '101', bot: BOT });
  assert.equal(again.posted, false);
  assert.equal(again.reason, 'pointer already posted for this run');
  assert.deepEqual(writesOf(gh), [], 'no second comment, no edit');
  assert.equal(gh.state.comments.filter((c) => CHECKPOINT_MARKER.exec(c.body)?.[1] === '101').length, 1);
});

test('a human comment that copies the pointer format is not a pointer: it neither blocks the post nor counts toward retention', async () => {
  const m = manifestFor('101');
  const forgedFor101 = {
    id: 7001, body: pointerComment({ runId: '101', artifact: ARTIFACT, integrity: m.integrity, expires: '2099-01-01' }),
    user: { login: 'mallory', type: 'User' }, created_at: '2026-12-01T00:00:00Z',
  };
  const gh = fakeGh([forgedFor101]);
  const r = await postPointer({ gh, subject: SUBJECT, manifest: m, agent: AGENT, artifact: ARTIFACT, runId: '101', bot: BOT });
  assert.equal(r.posted, true, 'the forged pointer does not stand in for the bot pointer');

  // Four live bot pointers and a forged one. The forged one must not count: with it counted, the new post would be the
  // sixth live pointer and one would be superseded. Without it, four plus the new one is exactly five: nothing superseded.
  const forged = { ...forgedFor101, id: 7002, body: pointerComment({ runId: 'forged', artifact: ARTIFACT, integrity: 'f'.repeat(64), expires: '2099-01-01' }) };
  const pointers = Array.from({ length: 4 }, (_, i) => botPointer(100 + i, `old${i}`, `2026-12-0${i + 2}T00:00:00Z`));
  const counted = fakeGh([...pointers, forged]);
  const r2 = await postPointer({ gh: counted, subject: SUBJECT, manifest: m, agent: AGENT, artifact: ARTIFACT, runId: '101', bot: BOT });
  assert.deepEqual(r2.superseded, [], 'four bot pointers and the new one fit within five');
  assert.deepEqual(writesOf(counted).map((c) => c.method), ['POST']);
});

test('a pointer from another bot or app, with the factory marker, is not a pointer: it neither blocks the post nor counts toward retention', async () => {
  const m = manifestFor('101');
  // A different bot account (and a login that only looks like the factory's) is `Bot`-typed; the author must equal the factory bot's login.
  const otherBot = (id, login) => ({
    id, body: pointerComment({ runId: '101', artifact: ARTIFACT, integrity: m.integrity, expires: '2099-01-01' }),
    user: { login, type: 'Bot' }, created_at: '2026-12-01T00:00:00Z',
  });
  const gh = fakeGh([otherBot(7101, 'other-app[bot]'), otherBot(7102, 'factory-bot[bot]x')]);
  const r = await postPointer({ gh, subject: SUBJECT, manifest: m, agent: AGENT, artifact: ARTIFACT, runId: '101', bot: BOT });
  assert.equal(r.posted, true, 'a pointer from another bot does not stand in for the factory pointer');

  const forged = Array.from({ length: 2 }, (_, i) => otherBot(7200 + i, `intruder${i}[bot]`));
  const pointers = Array.from({ length: 4 }, (_, i) => botPointer(100 + i, `old${i}`, `2026-12-0${i + 2}T00:00:00Z`));
  const counted = fakeGh([...pointers, ...forged]);
  const r2 = await postPointer({ gh: counted, subject: SUBJECT, manifest: m, agent: AGENT, artifact: ARTIFACT, runId: '101', bot: BOT });
  assert.deepEqual(r2.superseded, [], 'the forged Bot-typed pointers do not count: four bot pointers and the new one fit within five');
});

test('retention: the sixth live pointer supersedes the oldest one, and only that one is edited', async () => {
  const gh = fakeGh();
  for (let i = 1; i <= 5; i += 1) {
    await postPointer({ gh, subject: SUBJECT, manifest: manifestFor(String(i)), agent: AGENT, artifact: ARTIFACT, runId: String(i), bot: BOT });
  }
  const oldest = gh.state.comments.find((c) => CHECKPOINT_MARKER.exec(c.body)?.[1] === '1');
  gh.state.calls.length = 0;
  const r = await postPointer({ gh, subject: SUBJECT, manifest: manifestFor('6'), agent: AGENT, artifact: ARTIFACT, runId: '6', bot: BOT });
  assert.deepEqual(r.superseded, ['1']);
  const edits = writesOf(gh);
  assert.deepEqual(edits.map((c) => c.method), ['POST', 'PATCH']);
  assert.equal(edits[1].path, `/repos/{repo}/issues/comments/${oldest.id}`);
  assert.equal(edits[1].body.body, supersededBody('1'));
});

test('a truncated checkpoint is surfaced in its pointer for a human, with the rule that it is never resumed', async () => {
  const gh = fakeGh();
  await postPointer({ gh, subject: SUBJECT, manifest: manifestFor('101', { truncated: true, truncation: 'bundle' }), agent: AGENT, artifact: ARTIFACT, runId: '101', bot: BOT });
  const [post] = writesOf(gh);
  assert.match(post.body.body, /Checkpoint for run 101 is truncated\. Surfaced for a human to read: it is never resumed automatically\./);
});

test('a pointer is refused, with no request at all, when the capture refused or the manifest does not match this run', async () => {
  const m = manifestFor('101');
  const cases = [
    { notKept: true, manifest: null, reason: /capture refused/ },
    { manifest: null, reason: /no manifest/ },
    { manifest: { ...m, run_id: '999' }, reason: /integrity/ },
    { manifest: m, subject: { type: 'issue', number: 92 }, reason: /subject/ },
    { manifest: m, runId: '999', reason: /run does not match/ },
    { manifest: m, agent: 'story-writer', reason: /agent/ },
  ];
  for (const c of cases) {
    const gh = fakeGh();
    const r = await postPointer({
      gh, subject: c.subject ?? SUBJECT, manifest: c.manifest, notKept: c.notKept ?? false, agent: c.agent ?? AGENT,
      artifact: ARTIFACT, runId: c.runId ?? '101', bot: BOT,
    });
    assert.equal(r.posted, false);
    assert.match(r.reason, c.reason);
    assert.deepEqual(gh.state.calls, [], `no request for ${r.reason}`);
  }
});

test('resolveForSubject ignores a forged pointer: a human comment alone is a fresh start with only reads', async () => {
  const forged = {
    id: 7002, body: pointerComment({ runId: '101', artifact: ARTIFACT, integrity: 'e'.repeat(64), expires: '2099-01-01' }),
    user: { login: 'mallory', type: 'User' }, created_at: '2026-12-01T00:00:00Z',
  };
  const gh = fakeGh([forged]);
  const r = await resolveForSubject({ gh, subject: SUBJECT, artifactsDir: tmp('ckpt-none-'), deps: {}, defaultTip: null, bot: BOT });
  assert.equal(r.chosen, null);
  assert.deepEqual(r.skipped, []);
  assert.deepEqual(writesOf(gh), []);
});

test('resolveForSubject with a bot pointer whose artifact was not downloaded is a fresh start, and still only reads', async () => {
  const gh = fakeGh([botPointer(8001, '101')]);
  const r = await resolveForSubject({ gh, subject: SUBJECT, artifactsDir: tmp('ckpt-missing-'), deps: {}, defaultTip: null, bot: BOT });
  assert.equal(r.chosen, null);
  assert.ok(r.skipped.some((s) => s.run === '101' && s.step === 'artifact'), JSON.stringify(r.skipped));
  assert.deepEqual(writesOf(gh), []);
});

// --- The subcommands, run as the workflow runs them, against a local fake API ----------------------------------

let server; let apiUrl; let api = {}; let requests = [];

before(async () => {
  server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const path = req.url.split('?')[0];
    requests.push({ method: req.method, path, body });
    const send = (code, payload) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(payload)); };
    if (req.method === 'GET' && path === '/repos/o/r/issues/91/comments') return send(200, api.comments ?? []);
    if (req.method === 'POST' && path === '/repos/o/r/issues/91/comments') {
      return send(201, { id: 9001, body: JSON.parse(body).body, user: { login: BOT, type: 'Bot' }, created_at: '2026-12-16T00:00:00Z' });
    }
    if (req.method === 'GET' && path === '/repos/o/r/issues/91') return send(200, { state: 'open', title: 't', user: { login: 'h' }, labels: [{ name: 'spec:approved' }], body: '' });
    return send(404, { message: `no stub for ${req.method} ${path}` });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  apiUrl = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

function runCli(args, { cwd, runId = '' } = {}) {
  return new Promise((done) => {
    const p = spawn(process.execPath, [join(REAL, 'factory', 'cli.mjs'), ...args], {
      cwd,
      env: { ...process.env, FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT, GH_TOKEN: 'x', GITHUB_REPOSITORY: 'o/r', GITHUB_API_URL: apiUrl, FACTORY_TEST_ORIGIN: apiUrl, GITHUB_RUN_ID: runId, GITHUB_STEP_SUMMARY: '' },
    });
    let out = ''; let err = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => done({ code, out, err }));
  });
}

const WAKE = JSON.stringify({ agent: AGENT, subject: SUBJECT });

test('checkpoint-pointer posts the pointer through the API, with only reads and one comment write', { skip: 'L4: checkpoint-pointer is pilot-only (UNSUPPORTED_COMMAND); internal test in FR-35' }, async () => {
  const out = tmp('ckpt-cli-ptr-');
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifestFor('101')));
  api = { comments: [] };
  requests = [];
  const r = await runCli(['checkpoint-pointer', '--wake', WAKE, '--out', out], { cwd: out, runId: '101' });
  assert.equal(r.code, 0, r.err);
  assert.match(r.err, /checkpoint pointer posted/, 'summaries go to stderr');
  assert.deepEqual(requests.map((q) => q.method), ['GET', 'POST', 'GET']);
  assert.ok(requests.every((q) => q.path === '/repos/o/r/issues/91/comments'), 'nothing but the subject\'s comments');
  assert.match(JSON.parse(requests[1].body).body, /run=101 /);
});

test('checkpoint-pointer with no manifest says so and writes nothing', { skip: 'L4: checkpoint-pointer is pilot-only (UNSUPPORTED_COMMAND); internal test in FR-35' }, async () => {
  const out = tmp('ckpt-cli-none-');
  requests = [];
  const r = await runCli(['checkpoint-pointer', '--wake', WAKE, '--out', out], { cwd: out });
  assert.equal(r.code, 0, r.err);
  assert.match(r.err, /no checkpoint pointer: no manifest/, 'summaries go to stderr');
  assert.deepEqual(requests, []);
});

test('checkpoint-resolve writes its resolution file with reads only, and no label, comment or dispatch', { skip: 'L4: checkpoint-resolve is a denied command (UNSUPPORTED_COMMAND)' }, async () => {
  const out = tmp('ckpt-cli-res-');
  api = { comments: [{ id: 7003, body: 'hello', user: { login: 'mallory', type: 'User' }, created_at: '2026-12-01T00:00:00Z' }] };
  requests = [];
  const r = await runCli(['checkpoint-resolve', '--wake', WAKE, '--out', out], { cwd: out });
  assert.equal(r.code, 0, r.err);
  const res = JSON.parse(readFileSync(join(out, 'checkpoint-resolution.json'), 'utf8'));
  assert.equal(res.v, 1);
  assert.equal(res.chosen, null);
  assert.deepEqual(requests.map((q) => q.method), ['GET'], 'one read of the comments, no writes');
  assert.deepEqual(requests.filter((q) => q.method !== 'GET'), []);
});

// --- The apply job, as the workflow declares it ---------------------------------------------------------------

test('the apply job downloads the checkpoint and posts its pointer after apply, before finalize; the pointer step reads its wake from env', { skip: 'R3: reads .github/workflows/factory.yml' }, () => {
  const wf = readFileSync(join(REAL, '.github/workflows/factory.yml'), 'utf8');
  const start = wf.indexOf('\n  apply:\n');
  assert.ok(start >= 0, 'an apply job');
  const rest = wf.slice(start + 1);
  const nextJob = rest.slice(1).search(/\n {2}[a-z][a-z-]*:\n/);
  const block = nextJob < 0 ? rest : rest.slice(0, nextJob + 1);

  const at = (id) => block.indexOf(`- id: ${id}\n`);
  const apply = at('apply');
  const download = at('checkpoint-download');
  const pointer = at('checkpoint-pointer');
  const finalize = at('finalize');
  assert.ok(apply >= 0 && download > apply && pointer > download && finalize > pointer, 'apply, download, pointer, finalize in that order');

  const downloadStep = block.slice(download, pointer);
  assert.match(downloadStep, /uses: actions\/download-artifact@v4/);
  assert.match(downloadStep, /name: factory-\$\{\{ matrix\.wake\.agent \}\}-checkpoint/);
  assert.match(downloadStep, /path: out\/checkpoint/);
  assert.match(downloadStep, /continue-on-error: true/);

  const pointerStep = block.slice(pointer, finalize);
  assert.match(pointerStep, /run: node factory\/cli\.mjs checkpoint-pointer --wake "\$WAKE" --out out\/checkpoint/);
  assert.match(pointerStep, /continue-on-error: true/);
  assert.match(pointerStep, /WAKE: \$\{\{ toJSON\(matrix\.wake\) \}\}/);
  assert.match(pointerStep, /GH_TOKEN: \$\{\{ steps\.app\.outputs\.token \|\| github\.token \}\}/);
  assert.doesNotMatch(pointerStep, /github\.event/, 'no event text in the step');
});
