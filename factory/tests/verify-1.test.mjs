import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { route, ROSTER, EDITOR_AGENTS, RUNNER_LABELS } from '../lib/routes.mjs';
import { nextHop, incomingHop } from '../lib/hop.mjs';
import { STATUS, EVIDENCE, VERIFY_PATHS, LABELS, VERIFY_ENABLED } from '../lib/config.mjs';
import {
  evidenceMarker, verifySkipReason, verifyGreen, parseCriteria, validateCapture, sameSimState,
  evidenceBody, evidenceDescription, flaggedLines, verifyStatusOk, assetName, isFollowUpBranch, EVIDENCE_REMOVED_NOTE,
  placeEvidenceComment, findEvidenceComment, evidencePrefix,
} from '../lib/verify.mjs';
import { gifInfo, sniffKind, fileProblem, vetEvidence } from '../lib/evidence.mjs';
import { publishEvidence, captureFiles, cleanupEvidence, cleanupOnClose } from '../lib/evidence-gh.mjs';
import { requestVerifyIfGreen } from '../lib/verify-gh.mjs';
import { planEffects } from '../lib/effects.mjs';
import { readyPlan, verifyLine } from '../lib/ready.mjs';
import { validate } from '../lib/validate.mjs';
import { applyVerify, closeHooks } from '../cli.mjs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SHA = 'abcdef1234567890abcdef1234567890abcdef12';
const NEW = '1111111111112222222222223333333333334444';
const sha12 = (s) => s.slice(0, 12);

const result = {
  status: 'captured', map: '/Game/Maps/E1M01', seed: 7, summary_markdown: 'Docking shown in two shots.',
  criteria: [
    { criterion: 'The skid docks', verdict: 'matched', shows: 'the skid stops on the dock', shots: ['dock-start'] },
    { criterion: 'Boost drifts left', verdict: 'not_matched', shows: 'the skid drifts right', reason: 'mirrored input', shots: ['boost'] },
    { criterion: 'Reset works', verdict: 'not_capturable', shows: '', reason: 'a test count, not on screen' },
  ],
  sim_state: [{ shot: 'dock-start', hash: 'ab'.repeat(32) }],
};

const png = (extra = 0) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(24 + extra)]);

/** A GIF with the given frame delays (in hundredths of a second) and width. */
function gif({ width = 320, delays = [10, 10] } = {}) {
  const parts = [Buffer.from('GIF89a', 'latin1'), Buffer.from([width & 0xff, width >> 8, 2, 0, 0, 0, 0])];
  for (const d of delays) {
    parts.push(Buffer.from([0x21, 0xf9, 0x04, 0x00, d & 0xff, d >> 8, 0x00, 0x00]));
    parts.push(Buffer.from([0x2c, 0, 0, 0, 0, width & 0xff, width >> 8, 2, 0, 0x00, 0x02, 0x02, 0x44, 0x01, 0x00]));
  }
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
}

// ---------- the release (fake GitHub) ----------
function fakeRelease({ release = true, comments = [] } = {}) {
  const gh = {
    release: release ? { id: 5, upload_url: 'https://uploads.example/assets{?name,label}' } : null,
    assets: [], comments, calls: [], nextId: 100,
    async req(method, path, body) {
      gh.calls.push(`${method} ${path}`);
      if (method === 'GET' && /\/releases\/tags\/factory-evidence$/.test(path)) {
        if (!gh.release) throw new Error(`${method} ${path} -> 404: Not Found`);
        return { id: gh.release.id, upload_url: gh.release.upload_url };
      }
      if (method === 'POST' && path === '/repos/{repo}/releases') { gh.release = { id: 5, upload_url: 'https://uploads.example/assets{?name,label}' }; return { id: 5, upload_url: gh.release.upload_url }; }
      let m;
      if (method === 'DELETE' && (m = /\/releases\/assets\/(\d+)$/.exec(path))) { gh.assets = gh.assets.filter((a) => a.id !== Number(m[1])); return null; }
      if (method === 'PATCH' && (m = /\/issues\/comments\/(\d+)$/.exec(path))) { const c = gh.comments.find((x) => x.id === Number(m[1])); c.body = body.body; return c; }
      throw new Error(`req ${method} ${path}`);
    },
    async paged(path) {
      if (/\/releases\/5\/assets$/.test(path)) return gh.assets.map((a) => ({ ...a }));
      if (/\/issues\/\d+\/comments$/.test(path)) return gh.comments.map((c) => ({ ...c }));
      throw new Error(`paged ${path}`);
    },
    async upload(uploadUrl, name, bytes, contentType) {
      if (!uploadUrl.startsWith('https://uploads.example/assets')) throw new Error('bad upload url');
      const a = { id: gh.nextId++, name, size: bytes.length, content_type: contentType, browser_download_url: `https://github.com/x/y/releases/download/factory-evidence/${name}` };
      gh.assets.push(a);
      return a;
    },
  };
  return gh;
}

// ---------- routing ----------
const live = (over = {}) => ({ agent: 'cpp-implementer', open: true, halted: false, headRef: 'factory/issue-3', headSha: SHA, fork: false, autofix: false, noAutofix: false, ...over });
const dispatch = (over = {}) => ({ action: 'verify.requested', client_payload: { pr: 9, head_ref: 'factory/issue-3', head_sha: SHA, hop: 2, round: 0, ...over } });
const routeVerify = (payloadOver = {}, ctx = {}) => route('repository_dispatch', dispatch(payloadOver), { pr: live(), files: ['Source/Skid.cpp'], pinned: true, env: {}, verifyEnabled: true, ...ctx });

test('verify runs on an editor runner, one at a time, never on the perf runner', () => {
  assert.equal(ROSTER.verify.lane, 'windows');
  assert.ok(EDITOR_AGENTS.has('verify'));
  const [w] = routeVerify().wake;
  assert.equal(w.agent, 'verify');
  assert.deepEqual(w.runs_on, RUNNER_LABELS.editor);
  assert.ok(!w.runs_on.includes('unreal'), 'the perf runner is never used for verify');
  assert.equal(w.skip, undefined);
});

test('verify on a pinned factory PR with code changes is captured, not skipped', () => {
  const [w] = routeVerify().wake;
  assert.equal(w.lane, 'windows');
  assert.equal(w.skipCapture, undefined);
  assert.deepEqual(w.subject, { type: 'pr', number: 9, headRef: 'factory/issue-3', headSha: SHA });
});

test('verify skips docs, story, harness, chore and unpinned changes on the hosted lane, with the reason', () => {
  const cases = [
    [{ files: ['docs/factory.md'] }, 'docs only'],
    [{ files: ['Content/Data/Story/Scenes.csv'] }, 'story only'],
    [{ files: ['factory/lib/routes.mjs', 'tests/x.test.mjs'] }, 'harness only'],
    [{ files: ['scripts/unreal/build.ps1'] }, 'chore, no runtime change'],
    [{ files: ['README.md', 'Config/DefaultGame.ini'], pinned: true }, null],
    [{ files: ['Source/a.cpp'], pinned: false }, 'no acceptance criteria to capture'],
  ];
  for (const [ctx, reason] of cases) {
    const r = routeVerify({}, { files: ctx.files, pinned: ctx.pinned ?? true }).wake[0];
    if (reason === null) { assert.equal(r.skip, undefined, JSON.stringify(ctx)); continue; }
    assert.equal(r.skip, reason, JSON.stringify(ctx));
    assert.equal(r.lane, 'hosted');
    assert.equal(r.skipCapture, true);
    assert.equal(r.runs_on, undefined);
  }
});

test('verify is refused for a stale head, a closed, halted or forked PR, and a non-factory branch', () => {
  assert.match(routeVerify({ head_sha: NEW }).ignore, /stale/);
  assert.match(route('repository_dispatch', dispatch(), { pr: live({ open: false }), files: [], env: {}, verifyEnabled: true }).ignore, /closed/);
  assert.match(route('repository_dispatch', dispatch(), { pr: live({ halted: true }), files: [], env: {}, verifyEnabled: true }).ignore, /halted/);
  assert.match(route('repository_dispatch', dispatch(), { pr: live({ fork: true }), files: [], env: {}, verifyEnabled: true }).ignore, /fork/);
  const human = route('repository_dispatch', dispatch({ head_ref: 'feat/mine' }), { pr: live({ headRef: 'feat/mine' }), files: ['Source/a.cpp'], env: {}, verifyEnabled: true });
  assert.match(human.ignore, /not a factory branch or opted in/);
  assert.equal(human.wake.length, 0);
  // An opted-in human branch is captured too, once its checks are green.
  const optedIn = route('repository_dispatch', dispatch({ head_ref: 'feat/mine' }), { pr: live({ headRef: 'feat/mine', autofix: true }), files: ['Source/a.cpp'], pinned: true, env: {}, verifyEnabled: true });
  assert.equal(optedIn.wake[0].agent, 'verify');
});

test('verify counts as one hop and the chain stops at the fifth', () => {
  assert.equal(nextHop(incomingHop({ senderIsHuman: false, dispatchHop: 2 })), 3);
  assert.equal(nextHop(incomingHop({ senderIsHuman: false, dispatchHop: 5 })), null);
});

test('the skip rules name their reason, and a follow-up PR is never captured', () => {
  assert.equal(verifySkipReason({ files: ['docs/a.md'], branch: 'factory/issue-1', pinned: true }), 'docs only');
  assert.equal(verifySkipReason({ files: ['Source/a.cpp'], branch: 'factory/pr-4-tests', pinned: true }), 'factory follow-up PR');
  assert.equal(isFollowUpBranch('factory/pr-4-fix'), true);
  assert.equal(isFollowUpBranch('factory/issue-4'), false);
  // An unknown file list counts as capturable, as perf does.
  assert.equal(verifySkipReason({ files: [], branch: 'factory/issue-3', pinned: true }), null);
});

test('the evidence release tag never matches the release wake (v*), and capture covers game paths only', () => {
  assert.equal(EVIDENCE.release, 'factory-evidence');
  assert.ok(!/^v/.test(EVIDENCE.release));
  assert.ok(VERIFY_PATHS.some((re) => re.test('Source/SkidPatrolSkid/Private/Skid.cpp')));
  assert.ok(!VERIFY_PATHS.some((re) => re.test('Content/Data/Story/Scenes.csv')));
});

// ---------- the gate ----------
test('green means reviewers, perf, CI and tests are done on this commit; originality only for story changes', () => {
  const ok = (context) => ({ context, state: 'success' });
  const ci = { conclusion: 'success' };
  const all = [ok(STATUS.codeReview), ok(STATUS.perf)];
  assert.equal(verifyGreen({ statuses: all, files: ['Source/a.cpp'], ci, hasTests: true }).green, true);
  const noTests = verifyGreen({ statuses: all, files: ['Source/a.cpp'], ci, hasTests: false });
  assert.equal(noTests.green, false);
  assert.match(noTests.waiting.join(' '), /test-engineer/);
  const story = verifyGreen({ statuses: all, files: ['Content/Data/Story/Scenes.csv'], ci, hasTests: true });
  assert.match(story.waiting.join(' '), /factory\/originality \(not set\)/);
  assert.match(verifyGreen({ statuses: [ok(STATUS.codeReview), { context: STATUS.perf, state: 'pending' }], files: [], ci, hasTests: true }).waiting.join(' '), /perf \(pending\)/);
  assert.match(verifyGreen({ statuses: all, files: [], ci: { conclusion: 'failure' }, hasTests: true }).waiting.join(' '), /Factory CI \(failure\)/);
});

test('verifyStatusOk accepts success and a stated "No evidence", never a plain error or pending', () => {
  assert.equal(verifyStatusOk('success', 'Evidence: 2 matched'), true);
  assert.equal(verifyStatusOk('error', 'No evidence: Unreal MCP is not available'), true);
  assert.equal(verifyStatusOk('error', 'capture crashed'), false);
  assert.equal(verifyStatusOk('pending', 'Waiting for the capture to start'), false);
  assert.equal(verifyStatusOk(undefined), false);
});

// ---------- the criteria and the capture contract ----------
test('acceptance criteria are the top-level items under the heading; nested bullets are detail', () => {
  const brief = [
    '## Design brief', '', '### Acceptance criteria', '- [ ] The skid docks', '  - [ ] nested detail', '- [x] Boost drifts left', '', '### Open questions', '- [ ] not a criterion',
  ].join('\n');
  assert.deepEqual(parseCriteria(brief), ['The skid docks', 'Boost drifts left']);
  assert.deepEqual(parseCriteria('no criteria here'), []);
});

const goodCapture = () => ({
  map: '/Game/Maps/E1M01', seed: 7, fixed_fps: 60, resolution: '1280x720',
  inputs: [{ frame: 10, action: 'thrust', value: 1 }],
  shots: [{ name: 'dock-start', at_frame: 0, criterion: 'The skid docks' }, { name: 'dock-done', at_event: 'docked', criterion: 'The skid docks' }],
  clips: [{ name: 'boost', from_frame: 0, to_frame: 240, criterion: 'Boost drifts left' }],
});

test('the capture request must follow the contract: 60 fps, 720p, exactly one trigger per shot, bounded clips', () => {
  assert.deepEqual(validateCapture(goodCapture()), []);
  assert.ok(validateCapture({ ...goodCapture(), fixed_fps: 30 }).some((e) => /fixed_fps/.test(e)));
  assert.ok(validateCapture({ ...goodCapture(), resolution: '1920x1080' }).some((e) => /resolution/.test(e)));
  const both = goodCapture(); both.shots[0].at_event = 'x';
  assert.ok(validateCapture(both).some((e) => /exactly one/.test(e)));
  assert.ok(validateCapture({ ...goodCapture(), map: '/Engine/Maps/Empty' }).some((e) => /map/.test(e)));
  const long = goodCapture(); long.clips[0].to_frame = 600;
  assert.ok(validateCapture(long).some((e) => /longer than 8 seconds/.test(e)));
  const dup = goodCapture(); dup.clips[0].name = 'dock-start';
  assert.ok(validateCapture(dup).some((e) => /used twice/.test(e)));
  assert.ok(validateCapture({ ...goodCapture(), shots: [] }).length > 0);
  assert.ok(validateCapture({ ...goodCapture(), inputs: Array.from({ length: 2001 }, () => ({ frame: 1, action: 'a' })) }).length > 0);
});

test('two runs of one capture are the same run when every shot hash matches', () => {
  assert.deepEqual(sameSimState([{ shot: 'a', hash: '1' }], [{ shot: 'a', hash: '1' }]), { same: true, differing: [] });
  assert.deepEqual(sameSimState([{ shot: 'a', hash: '1' }], [{ shot: 'a', hash: '2' }]), { same: false, differing: ['a'] });
  assert.equal(sameSimState([], []).same, false);
});

test('the verify result schema accepts a capture and refuses a status it does not know', () => {
  const schema = JSON.parse(readFileSync(new URL('../schemas/verify.json', import.meta.url), 'utf8'));
  const captured = { status: 'captured', map: '/Game/Maps/E1M01', seed: 7, summary_markdown: 'ok', criteria: [{ criterion: 'The skid docks', verdict: 'matched', shows: 'docked', shots: ['dock-start'] }], sim_state: [{ shot: 'dock-start', hash: 'ab' }] };
  assert.deepEqual(validate(schema, captured), []);
  assert.ok(validate(schema, { ...captured, status: 'done' }).length > 0);
  assert.ok(validate(schema, { ...captured, criteria: [{ criterion: 'x', verdict: 'maybe', shows: '' }] }).length > 0);
  assert.ok(validate(schema, { ...captured, criteria: [{ criterion: 'x', verdict: 'matched', shows: '', shots: ['../etc'] }] }).length > 0);
});

// ---------- the comment and status ----------


test('the evidence comment lists each criterion, groups the images, and flags what did not match', () => {
  const body = evidenceBody({ result, uploaded: [{ stem: 'dock-start', url: 'https://dl/a.png', criterion: 'The skid docks' }], dropped: [{ name: 'big.gif', reason: 'GIF is over 6 MB' }], sha: SHA, briefCriteria: [] });
  assert.match(body, /## Evidence for `abcdef123456`/);
  assert.match(body, /- ✅ The skid docks — the skid stops on the dock/);
  assert.match(body, /- ⚠️ Boost drifts left — the skid drifts right \(did not match: mirrored input\)/);
  assert.match(body, /- ➖ Reset works — not capturable: a test count, not on screen/);
  assert.match(body, /!\[dock-start\]\(https:\/\/dl\/a\.png\)/);
  assert.match(body, /`big\.gif` \(GIF is over 6 MB\)/);
  assert.match(body, /Evidence supplements the tests; it does not replace them\./);
  assert.deepEqual(flaggedLines(body), ['⚠️ Boost drifts left — the skid drifts right (did not match: mirrored input)']);
});

test('a brief criterion the capture did not report is said so, not left out', () => {
  const body = evidenceBody({ result: { ...result, criteria: [] }, uploaded: [], dropped: [], sha: SHA, briefCriteria: ['Lights come on'] });
  assert.match(body, /- ➖ Lights come on — not capturable: the capture script reported nothing/);
  assert.match(body, /_No images were published/);
});

test('the status line counts verdicts, dropped files, and missing brief criteria', () => {
  assert.equal(evidenceDescription(result.criteria, 0, 0), 'Evidence: 1 matched, 1 not matched, 1 not capturable');
  assert.equal(evidenceDescription(result.criteria, 2, 1), 'Evidence: 1 matched, 1 not matched, 2 not capturable; 2 dropped');
  assert.ok(evidenceDescription(result.criteria, 0, 0).length <= 140);
});

test('the effects: a capture comments then sets success; a skip sets success; no evidence sets an error that says so', () => {
  const subject = { type: 'pr', number: 9, headSha: SHA };
  const cap = planEffects('verify', result, { hop: 3, subject, evidence: { uploaded: [], dropped: [] }, briefCriteria: [], briefMissing: 0 });
  assert.deepEqual(cap.map((e) => e.op), ['comment', 'status']);
  assert.ok(cap[0].body.includes(evidenceMarker(9, SHA)));
  assert.equal(cap[1].state, 'success');
  assert.equal(cap[1].context, STATUS.verify);
  assert.match(cap[1].description, /^Evidence: 1 matched, 1 not matched/);

  const skip = planEffects('verify', { status: 'skipped', summary_markdown: 'x' }, { hop: 2, subject, skip: 'docs only' });
  assert.deepEqual(skip.map((e) => [e.op, e.state, e.description]), [['status', 'success', 'Skipped: docs only']]);

  const none = planEffects('verify', { status: 'no-evidence', reason: 'Unreal MCP is not available', summary_markdown: 'x' }, { hop: 2, subject });
  const st = none.find((e) => e.op === 'status');
  assert.equal(st.state, 'error');
  assert.match(st.description, /^No evidence: Unreal MCP is not available/);
  assert.equal(verifyStatusOk(st.state, st.description), true);
  // A model that reports "skipped" without the route's skip is still an error, not a pass.
  const modelSkip = planEffects('verify', { status: 'skipped', summary_markdown: 'x', reason: 'why' }, { hop: 2, subject });
  assert.equal(modelSkip.find((e) => e.op === 'status').state, 'error');
});

// ---------- the ready gate ----------
test('ready: a "No evidence" verify still pings, and the ping links the evidence and bolds what to check', () => {
  const pr = { number: 9, state: 'open', draft: false, head: { ref: 'factory/issue-3', sha: SHA }, labels: [] };
  const ci = { conclusion: 'success', html_url: 'https://ci/1' };
  const base = { pr, files: ['Source/a.cpp'], comments: [], reviewers: ['fixture-maintainer'], ci, verifyOn: true };
  const ok = (context, description = 'ok') => ({ context, state: 'success', description });
  const statuses = [ok(STATUS.codeReview), ok(STATUS.perf)];
  assert.match(readyPlan({ ...base, statuses }).reason, /factory\/verify \(not set\)/);
  assert.match(readyPlan({ ...base, statuses: [...statuses, { context: STATUS.verify, state: 'pending', description: 'Waiting for the capture to start' }] }).reason, /factory\/verify \(pending\)/);
  const none = readyPlan({ ...base, statuses: [...statuses, { context: STATUS.verify, state: 'error', description: 'No evidence: Unreal MCP is not available' }] });
  assert.equal(none.ready, true);
  assert.match(none.effects[1].body, /\*\*No evidence: Unreal MCP is not available\*\*/);

  const flagged = readyPlan({
    ...base, statuses: [...statuses, ok(STATUS.verify, 'Evidence: 1 matched, 2 not matched, 0 not capturable')],
    evidence: { url: 'https://github.com/x/y/issues/9#issuecomment-1', flagged: ['⚠️ Boost drifts left — drifts right'] },
  });
  assert.equal(flagged.ready, true);
  const body = flagged.effects[1].body;
  assert.match(body, /\*\*Evidence: 1 matched, 2 not matched, 0 not capturable\*\*/);
  assert.match(body, /\[screenshots and GIFs\]\(https:\/\/github\.com\/x\/y\/issues\/9#issuecomment-1\)/);
  assert.match(body, /\*\*Look at these before merging\*\*/);
  assert.match(body, /- \*\*⚠️ Boost drifts left — drifts right\*\*/);
  // The label is always bold; only a concern (No evidence, or a non-zero "not matched") bolds the description.
  assert.equal(verifyLine({ description: 'Evidence: 3 matched, 0 not matched, 0 not capturable' }).includes('**Evidence'), false);
  assert.equal(verifyLine({ description: 'Evidence: 3 matched, 1 not matched, 0 not capturable' }).includes('**Evidence: 3 matched, 1 not matched'), true);
});

// ---------- evidence files ----------




test('a GIF is read for its width, length and fastest frame, and a bad one is refused', () => {
  const g = gifInfo(gif({ width: 640, delays: [10, 10, 10] }));
  assert.equal(g.ok, true);
  assert.equal(g.width, 640);
  assert.equal(g.frames, 3);
  assert.equal(g.seconds, 0.3);
  assert.equal(g.fastestMs, 100);
  assert.equal(gifInfo(gif({ delays: [0] })).fastestMs, 100, 'a zero delay shows at 100 ms, as browsers do');
  assert.equal(gifInfo(Buffer.from('GIF89a')).ok, false);
  assert.equal(gifInfo(gif().subarray(0, 40)).ok, false, 'a truncated GIF is refused');
  assert.equal(sniffKind(png()), 'png');
  assert.equal(sniffKind(gif()), 'gif');
  assert.equal(sniffKind(Buffer.from('hello')), null);
});

test('the limits on a GIF: width, length, frame rate and size', () => {
  assert.equal(fileProblem(gif({ delays: [10, 10] }), 'gif'), null);
  assert.match(fileProblem(gif({ width: 800, delays: [10] }), 'gif'), /wider than 640/);
  assert.match(fileProblem(gif({ delays: Array.from({ length: 90 }, () => 10) }), 'gif'), /longer than 8 s/);
  assert.match(fileProblem(gif({ delays: [4, 4] }), 'gif'), /faster than 12 fps/);
  assert.match(fileProblem(png(EVIDENCE.pngBytes), 'png'), /PNG is over/);
});

test('vetting names and drops: a wrong type, a bad name, a count over the limit', () => {
  const pr = 9;
  const out = vetEvidence([
    { file: 'dock-start.png', bytes: png(), meta: { criterion: 'The skid docks' } },
    { file: 'liar.gif', bytes: png() },
    { file: 'Bad Name.png', bytes: png() },
    { file: 'notes.txt', bytes: png() },
    { file: 'boost.gif', bytes: gif({ delays: [10, 10] }) },
  ], { pr, sha: SHA });
  assert.deepEqual(out.accepted.map((a) => a.name), [`pr-9-${sha12(SHA)}-dock-start.png`, `pr-9-${sha12(SHA)}-boost.gif`]);
  const reasons = Object.fromEntries(out.dropped.map((d) => [d.name, d.reason]));
  assert.match(reasons['liar.gif'], /its bytes are a PNG, not GIF/);
  assert.match(reasons['Bad Name.png'], /\[a-z0-9-\]/);
  assert.match(reasons['notes.txt'], /must end in .png or .gif/);
  const many = Array.from({ length: EVIDENCE.perPrFiles + 1 }, (_, i) => ({ file: `s${i}.png`, bytes: png() }));
  const capped = vetEvidence(many, { pr, sha: SHA });
  assert.equal(capped.accepted.length, EVIDENCE.perPrFiles);
  assert.match(capped.dropped[0].reason, /8-file limit/);
  assert.equal(assetName(9, SHA, 'x', 'png'), `pr-9-${sha12(SHA)}-x.png`);
});



test('publish: uploads the vetted files, replaces the same name, and prunes this PR\'s older heads only', async () => {
  const gh = fakeRelease();
  gh.assets.push({ id: 1, name: `pr-9-${'0'.repeat(12)}-old.png` }, { id: 2, name: 'pr-10-aaaaaaaaaaaa-keep.png' });
  const first = await publishEvidence(gh, { pr: 9, sha: SHA, files: [{ file: 'dock-start.png', bytes: png(), meta: { criterion: 'The skid docks', shot: 'dock-start' } }] });
  assert.equal(first.uploaded.length, 1);
  assert.equal(first.uploaded[0].url.startsWith('https://github.com/'), true);
  assert.equal(gh.assets.some((a) => a.id === 1), false, 'the older head of PR 9 is pruned');
  assert.equal(gh.assets.some((a) => a.name === 'pr-10-aaaaaaaaaaaa-keep.png'), true, 'another PR is untouched');
  // Publishing the same head again replaces its file rather than duplicating it.
  await publishEvidence(gh, { pr: 9, sha: SHA, files: [{ file: 'dock-start.png', bytes: png(), meta: {} }] });
  assert.equal(gh.assets.filter((a) => a.name === `pr-9-${sha12(SHA)}-dock-start.png`).length, 1);
  assert.equal(gh.calls.some((c) => c.startsWith('POST /repos/{repo}/releases')), false, 'the release exists, so none is created');
});

