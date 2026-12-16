// `ready`, `scope`, `reconcile` and `dependency-probe`: the small read-mostly commands.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { probeLore, staleNote } from '../lib/dependency.mjs';
import { marker } from '../lib/hop.mjs';
import { execute } from '../lib/github.mjs';
import { readSnapshot } from '../lib/reconcile-gh.mjs';
import { nextWatermark, reconcile, renderTracking, scanNote, trackingSignature, watermarkDue } from '../lib/reconcile.mjs';
import { PERF_PATHS } from '../lib/config.mjs';
import { announceIfReady } from '../lib/ready.mjs';
import { ROOT, ghClient, setOutput, summary, parseWake, git } from './shared.mjs';
import { prDependencyContext } from './route-context.mjs';

// The ready ping runs in its own workflow job (`ready`), serialized per PR, after apply. Apply
// never runs it, so a burst of applies on one PR cannot race the ping.
const READY_AGENTS = new Set(['code-reviewer', 'originality-reviewer', 'perf-sentinel', 'verify']);
export async function cmdReady(a) {
  const w = parseWake(a) ?? {};
  if (w.subject?.type !== 'pr' || !READY_AGENTS.has(w.agent)) { summary(`ready: no check for ${w.agent ?? 'unknown agent'}`); return; }
  const ready = await announceIfReady(ghClient(), w.subject.number, { execute });
  summary(ready.ready ? `#${w.subject.number} is ready for review; reviewers notified` : `#${w.subject.number} not announced: ${ready.reason}`);
}

/**
 * `scope --base A --head B`: does the change reach the game (runtime=true) or only docs, the factory and
 * story text (runtime=false)? CI skips the Windows build and Unreal tests when it doesn't. Anything it
 * can't work out counts as runtime. Content/Data/Story is runtime here: Unreal tests may read it.
 */
export function cmdScope(a) {
  const r = a.base && a.head && !/^0+$/.test(String(a.base)) ? spawnSync('git', ['diff', '--name-only', String(a.base), String(a.head)], { cwd: ROOT, encoding: 'utf8' }) : null;
  const files = r && r.status === 0 ? r.stdout.split('\n').map((l) => l.trim()).filter(Boolean) : [];
  const runtime = files.length === 0 || files.some((f) => PERF_PATHS.some((re) => re.test(f)) || /^Content\//.test(f));
  setOutput('runtime', String(runtime));
  console.log(`scope: ${files.length} changed file(s); runtime=${runtime}`);
}

/**
 * `reconcile --mode scan|write`: find stuck factory work and plan the repairs. No model call.
 * scan: reads GitHub with the read-only token, plans, and writes findings.json, repairs.json and tracking.json
 *       to the directory (default out/reconcile) plus the job summary. It writes nothing to GitHub.
 * write: with the App token, executes the planned repairs and the summary edit. It reads only that directory.
 * The summary comment is edited only when its signature changes; a repair that throws is reported and fails the job.
 */
export async function cmdReconcile(a) {
  const dir = resolve(String(a.dir ?? join(ROOT, 'out', 'reconcile')));
  mkdirSync(dir, { recursive: true });
  if (a.mode === 'scan') return reconcileScan(dir);
  if (a.mode === 'write') return reconcileWrite(dir);
  throw new Error('reconcile needs --mode scan or --mode write');
}

async function reconcileScan(dir) {
  const now = Date.now();
  const snapshot = await readSnapshot(ghClient(), { env: process.env, root: ROOT, now });
  const plan = reconcile(snapshot, now);
  const prev = snapshot.tracking?.body ?? null;
  // The watermark is only kept in the tracking comment, so without one nothing is stored. It moves to the scan's
  // start (held back to the oldest run still open) at most once a day; a quiet repo does not edit the comment.
  const trackingIssue = snapshot.trackingIssue;
  const stored = snapshot.runWindow?.watermark ?? null;
  const next = nextWatermark({ scanStart: now, runs: snapshot.runs });
  const due = Boolean(trackingIssue) && watermarkDue({ stored, next, now });
  const watermark = trackingIssue ? (due ? next : stored) : null;
  const { sig, body, dispatches } = renderTracking({ findings: plan.findings, repairs: plan.repairs, prev, now, watermark });
  const changed = trackingSignature(prev) !== sig || due;
  writeFileSync(join(dir, 'findings.json'), JSON.stringify(plan.findings, null, 2));
  writeFileSync(join(dir, 'repairs.json'), JSON.stringify(plan.repairs, null, 2));
  writeFileSync(join(dir, 'tracking.json'), JSON.stringify({ issue: trackingIssue, id: snapshot.tracking?.id ?? null, changed, body, sig, watermark }, null, 2));
  summary(`${body}\n\n${scanNote({ trackingIssue, changed, window: snapshot.runWindow, dispatches })}`);
  console.log(`reconcile: ${plan.findings.length} finding(s), ${plan.repairs.length} repair(s), summary ${changed ? 'changed' : 'unchanged'}`);
}

async function reconcileWrite(dir) {
  const repairs = JSON.parse(readFileSync(join(dir, 'repairs.json'), 'utf8'));
  const tracking = JSON.parse(readFileSync(join(dir, 'tracking.json'), 'utf8'));
  const gh = ghClient();
  const failed = [];
  for (const r of repairs) {
    try {
      await execute(gh, [r.effect]);
    } catch (e) {
      // The attempt stays recorded in the summary, so the guard counts it: a failed write is not retried at once.
      failed.push(`${r.key}: ${e.message}`);
      console.error(`reconcile repair ${r.key} failed: ${e.message}`);
    }
  }
  if (tracking.changed && tracking.issue) {
    const body = `${tracking.body}\n${marker(0, 'reconcile', 0)}`;
    const effect = tracking.id ? { op: 'updateComment', id: tracking.id, body } : { op: 'comment', issue: tracking.issue, body };
    await execute(gh, [effect]);
  }
  summary(`Reconcile wrote ${repairs.length - failed.length}/${repairs.length} repair(s)${failed.length ? `; failed: ${failed.join('; ')}` : ''}.`);
  if (failed.length) throw new Error(`${failed.length} reconcile repair(s) failed`);
}

/**
 * `dependency-probe --pr N`: the read-only check the unreal job runs before it compiles. It reads the PR's
 * dependency (labels and bot comments), its changed files, lore-manifest.json and the CI Lore workspace
 * (CIM_LORE_WORKSPACE). It writes no labels, comments or statuses; the dispatch job records a clear.
 * Outputs: `waiting` (skip the integrated checks), `cleared` (the wait clears now), `reason`, `waiting_for`.
 * CIM_LORE_REVISIONS (comma-separated) lists the revisions the workspace reports present. Without it the
 * revision check fails closed: a Lore wait then clears only by a person removing the label (open question 5, #63).
 */
export async function cmdDependencyProbe(a) {
  const number = Number(a.pr ?? process.env.PR_NUMBER);
  const out = (waiting, cleared, reason, waitingFor = '') => {
    const clean = (s) => String(s ?? '').replace(/[\r\n]+/g, ' ').slice(0, 300);
    setOutput('waiting', String(waiting));
    setOutput('cleared', String(cleared));
    setOutput('reason', clean(reason));
    setOutput('waiting_for', clean(waitingFor));
    console.log(`dependency: ${cleared ? 'cleared' : waiting ? 'waiting' : 'none'}${reason ? `: ${reason}` : ''}`);
  };
  if (!Number.isInteger(number)) return out(false, false, 'no pull request');
  const gh = ghClient();
  const { dependency: dep, changedShas } = await prDependencyContext(gh, number);
  if (!dep.set) return out(false, false, 'no dependency is set');
  const changedPaths = changedShas.map((f) => f.path);
  const stale = staleNote(dep, changedPaths);
  if (stale) return out(false, true, stale);
  if (dep.generic) return out(true, false, 'a label with no dependency record; a person removes it to clear', dep.waitingFor);
  const manifestPath = join(ROOT, 'lore-manifest.json');
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null;
  const workspace = process.env.CIM_LORE_WORKSPACE ? String(process.env.CIM_LORE_WORKSPACE) : '';
  const present = new Set(String(process.env.CIM_LORE_REVISIONS ?? '').split(',').map((s) => s.trim()).filter(Boolean));
  const probe = probeLore({
    manifest,
    changedPaths,
    readFile: (p) => (workspace && existsSync(join(workspace, p)) ? readFileSync(join(workspace, p)) : null),
    sha256: (bytes) => createHash('sha256').update(bytes).digest('hex'),
    revisionPresent: (r) => present.has(r),
  });
  return out(!probe.clear, probe.clear, probe.reason, dep.waitingFor);
}
