// `infra` and `escape`: runner preflight classification and defect attribution.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { candidates } from '../lib/escape.mjs';
import { classifyPreflight, classifyText, runnerSlot } from '../lib/infra.mjs';

/**
 * `infra`: classify a preflight output file into out/infra.json (the class, check, runner, slot, attempt and the
 * retry decision). Exit 0 when healthy (no infra.json is written), 2 when a check failed, so the workflow can stop.
 * `--cleaned-from FILE` is the first preflight's output, given when the re-check passed after a guarded clean: the
 * healthy runner is then stamped `recovery: cleaned` (only for a workspace_corrupt first failure), and no retry runs.
 * `--log FILE` classifies a failed job's log instead of a preflight: exit 2 when the log carries an infrastructure
 * signature (a locked DLL, a broken checkout), so CI does not send build.failed for it (#93). It writes nothing
 * for a log that matches no signature, and never stamps a runner.
 * Usage: cli.mjs infra --text out/preflight.txt [--cleaned-from out/preflight-first.txt] [--runner NAME] [--slot ID] [--attempt 1] [--out out]
 *        cli.mjs infra --log logs/ci-build-win64.log [--out out]
 */
export async function cmdInfra(a) {
  const logMode = a.log !== undefined;
  const textFile = String(logMode ? a.log : (a.text ?? ''));
  const text = textFile && existsSync(textFile) ? readFileSync(textFile, 'utf8') : '';
  const outDir = String(a.out ?? 'out');
  // The slot is resolved once, here, so the failure path and the healthy stamp read the same value (#93).
  const ctx = { runner: a.runner ? String(a.runner) : (process.env.RUNNER_NAME ?? null), slot: runnerSlot(a.slot, process.env), infraAttempt: Number(a.attempt ?? 1) || 1 };
  if (logMode) {
    const hit = classifyText(text, ctx);
    if (!hit) { console.log('infra: no infrastructure signature in the log'); return; }
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, 'infra.json'), JSON.stringify(hit, null, 2));
    console.log(`infra: log matches ${hit.class} (${hit.check ?? 'no check'})`);
    process.exitCode = 2;
    return;
  }
  const cls = classifyPreflight(text, ctx);
  mkdirSync(outDir, { recursive: true });
  if (!cls) {
    // Healthy: record which runner passed, so finalize stamps this run with it (runner, slot, attempt). A pass after
    // the guarded clean is a recovery that worked: the same runner ran the job, so nothing is retried (#93).
    const slot = ctx.slot;
    let recovery = null;
    if (a['cleaned-from'] && existsSync(String(a['cleaned-from']))) {
      const first = classifyPreflight(readFileSync(String(a['cleaned-from']), 'utf8'), ctx);
      if (first?.class === 'workspace_corrupt') recovery = 'cleaned';
    }
    writeFileSync(join(outDir, 'runner.json'), JSON.stringify({ runner: ctx.runner, slot, infra_attempt: ctx.infraAttempt, ok: true, recovery }, null, 2));
    if (recovery) console.log('infra: preflight healthy after the clean (recovery: cleaned)');
    console.log('infra: preflight healthy');
    return;
  }
  writeFileSync(join(outDir, 'infra.json'), JSON.stringify(cls, null, 2));
  console.log(`infra: ${cls.class} (${cls.check ?? 'no check'}), recovery ${cls.recovery}`);
  process.exitCode = 2;
}

/** escape candidates --paths <a,b> [...] [--since <ref>] [--limit 5]: read-only attribution for a defect. No model, no writes. */
export async function cmdEscape(a) {
  const [sub] = a._.slice(1);
  if (sub !== 'candidates' || a.paths === undefined && a._.length < 3) throw new Error('usage: escape candidates --paths <p,...> [--since <ref>] [--limit 5]');
  const paths = [...(typeof a.paths === 'string' ? a.paths.split(',') : []), ...a._.slice(2)].map((p) => p.trim()).filter(Boolean);
  const limit = Math.min(Number(a.limit ?? 5) || 5, 5);
  const issuePr = a.issue_pr === undefined || a.issue_pr === true ? null : Number(a.issue_pr);
  const result = candidates({
    repoDir: resolve(a.repo ?? '.'),
    ref: typeof a.since === 'string' ? a.since : 'origin/main',
    paths,
    issuePr,
    defectIsSource: paths.some((p) => p.startsWith('Source/')),
    limit,
  });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
