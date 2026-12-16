// Labels the factory needs on GitHub. `node factory/cli.mjs labels` syncs them.
import { LABELS, KINDS } from './config.mjs';

export const LABEL_SPECS = [
  { name: LABELS.needsSpec, color: 'fbca04', description: 'Wakes spec-writer' },
  { name: LABELS.needsPlan, color: 'fbca04', description: 'Wakes architect (systems work)' },
  { name: LABELS.specReady, color: '0e8a16', description: 'Brief ready; waiting for your approval' },
  { name: LABELS.specApproved, color: '1d76db', description: 'Human gate: starts the build (humans only)' },
  { name: LABELS.inPr, color: 'c5def5', description: 'A factory pull request is open' },
  { name: LABELS.halted, color: 'b60205', description: 'Hop limit or gate violation; a human must act' },
  { name: LABELS.ready, color: 'a2eeef', description: 'Ready for review: every factory check is green and the reviewers were pinged. Set and removed by the factory only' },
  { name: LABELS.noAutofix, color: 'b60205', description: 'Opt out: the factory leaves this PR\'s review comments and builds to a human' },
  { name: LABELS.autofix, color: '0e8a16', description: 'Opted in: the factory fixes review comments and failing builds on this PR\'s branch' },
  { name: LABELS.duplicate, color: 'cfd3d7', description: 'Duplicate of another issue' },
  { name: LABELS.blocker, color: 'd93f0b', description: 'Blocks the current milestone' },
  { name: LABELS.playtest, color: 'f9d0c4', description: 'Found in a playtest' },
  { name: LABELS.factoryChanges, color: 'b60205', description: 'Touches the factory itself: review the diff closely' },
  { name: LABELS.nits, color: 'bfd4f2', description: 'Non-blocking nits from reviews; the nit-sweeper works them in bulk' },
  { name: LABELS.decomposed, color: 'c2e0c6', description: 'Tracker: its oversized work was split into sub-issues; close it when they merge' },
  { name: LABELS.lineReview, color: 'bfd4f2', description: 'Weekly line review report: the factory reads its own run telemetry. Not triaged; the report is upserted each week' },
  { name: LABELS.awaitingLore, color: 'd4c5f9', description: 'Waiting on a human or Lore: integrated Unreal checks are held until it clears' },
  ...KINDS.map((k) => ({ name: `kind:${k}`, color: '5319e7', description: `Kind: ${k}` })),
  ...['low', 'medium', 'high', 'critical'].map((s) => ({ name: `severity:${s}`, color: 'e99695', description: `Severity: ${s}` })),
];
