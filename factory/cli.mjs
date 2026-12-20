#!/usr/bin/env node
// cimmeria-factory CLI. Workflows call this; so can you, for dry runs.
//
//   node factory/cli.mjs route                         decide who wakes (reads GITHUB_EVENT_NAME/PATH)
//   node factory/cli.mjs run   --agent A --wake JSON   run the agent headless, write result.json
//   node factory/cli.mjs apply --agent A --wake JSON --result result.json [--dry-run]
//   node factory/cli.mjs bundle --wake JSON --result result.json --out branch.bundle   (agent job)
//   node factory/cli.mjs checkpoint --wake JSON --result result.json --out out/checkpoint --ended OUTCOME   (agent job, #91: best effort)
//   node factory/cli.mjs checkpoint-resolve --wake JSON [--artifacts DIR] [--out out]   (apply job, #91: GET only; writes out/checkpoint-resolution.json)
//   node factory/cli.mjs checkpoint-pointer --wake JSON [--out out/checkpoint]          (apply job, #91: posts the bot pointer; best effort)
//   node factory/cli.mjs push   --wake JSON --result result.json --bundle branch.bundle (apply job)
//   node factory/cli.mjs finalize --out out            record a run's outcome (always runs, last)
//   node factory/cli.mjs ready --wake <json>            announce a PR is ready (its own job, serialized per PR)
//   node factory/cli.mjs republish --run ID [--agent A] [--out out] [--resume] [--dry-run]   human-only re-publish of a preserved run
//   node factory/cli.mjs dispatch --type build.failed --payload JSON
//   node factory/cli.mjs decompose --issue N [--dry-run]   create and link the sub-issues of an approved decomposed plan (apply lane)
//   node factory/cli.mjs dispatch --type playtest.reported --file notes.txt --build <sha>
//   node factory/cli.mjs reconcile --mode scan|write [--dir out/reconcile]   find stuck work; write repairs (factory-reconcile.yml)
//   node factory/cli.mjs trace --fixture F [--out P]    offline policy trace of a fixture (no network)
//   node factory/cli.mjs labels                        sync factory labels to the repository
//   node factory/cli.mjs --commands                    print the subcommand names, one per line (the finalize step asks the default branch's copy)
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { args, recordingFailures } from './commands/shared.mjs';
import { cmdRoute, cmdDecompose } from './commands/route.mjs';
import { cmdRun } from './commands/run.mjs';
import { cmdApply } from './commands/apply.mjs';
import { cmdCheckpoint, cmdCheckpointResolve, cmdCheckpointPointer, cmdScorecard, cmdFinalize } from './commands/record.mjs';
import { cmdBundle, cmdPush, cmdDispatch, cmdLabels } from './commands/branch.mjs';
import { cmdReady, cmdScope, cmdReconcile, cmdDependencyProbe } from './commands/misc.mjs';
import { cmdRepublish } from './commands/republish.mjs';
import { cmdInfra, cmdEscape } from './commands/infra-escape.mjs';
import { cmdTrace } from './commands/trace.mjs';
import { runEntry } from './cimmeria/entry.mjs';
import { startupRefusal } from './cimmeria/startup.mjs';

// Every donor export keeps its name here: tests and the finalize step import them from cli.mjs.
export { dispatchPrNumber, infraRetryPr, closeHooks, openDocsPrNumber, docsPushRefusal, docsFacts, amendmentsFor, routeComment } from './commands/route-context.mjs';
export { SPEC_READERS, telemetry, resumeImplementer, cmdRun, compactWindow, runArgs, finishRun, extractStructured, staleReason } from './commands/run.mjs';
export { reviewScope, runReviewMode, roundRecordEffects, storeRoundRecord, closeDocsDuplicates, dispatchAudit, applyAudit, recordPackage, cmdApply, applyVerify } from './commands/apply.mjs';
export { cmdReady } from './commands/misc.mjs';
export { pushBundle } from './commands/branch.mjs';

export const COMMANDS = {
  escape: cmdEscape, route: cmdRoute, decompose: cmdDecompose, republish: cmdRepublish, run: cmdRun,
  apply: recordingFailures('apply', cmdApply), checkpoint: cmdCheckpoint, 'checkpoint-resolve': cmdCheckpointResolve,
  'checkpoint-pointer': cmdCheckpointPointer, bundle: cmdBundle, push: recordingFailures('push', cmdPush),
  dispatch: cmdDispatch, labels: cmdLabels, scope: cmdScope, scorecard: cmdScorecard, finalize: cmdFinalize,
  finish: cmdFinalize, ready: cmdReady, 'dependency-probe': cmdDependencyProbe, reconcile: cmdReconcile, infra: cmdInfra,
  trace: cmdTrace,
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = args(process.argv.slice(2));
  if (a.commands === true) { process.stdout.write(`${Object.keys(COMMANDS).join('\n')}\n`); process.exit(0); }
  const cmd = COMMANDS[a._[0]];
  if (!cmd) { console.error(`usage: factory/cli.mjs <${Object.keys(COMMANDS).join('|')}>`); process.exit(64); }
  const refusal = startupRefusal(a._[0], process.env);
  if (refusal) { console.error(`factory: refused: ${refusal}`); process.exit(1); }
  Promise.resolve(runEntry(a._[0], cmd, a)).catch((e) => { console.error(e.message); process.exit(1); });
}