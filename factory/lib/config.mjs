// Factory-wide constants. One place to change the rules the design doc sets.

/** No chain runs more than this many agent steps without a human. */
export const MAX_HOPS = 5;
/**
 * Fix rounds a pull request gets from a blocking review, from either fixer (the implementer on a factory/
 * branch, the review-fixer on an opted-in human PR). Each round restarts the hop count at 1, so the cap
 * is on rounds, not on the steps a round takes. The first HAIKU_FIX_ROUNDS run on Haiku, the rest on Sonnet.
 */
export const MAX_FIX_ROUNDS = 7;
export const HAIKU_FIX_ROUNDS = 4;

/** Labels the factory reads or writes. `create-labels` syncs these to GitHub. */
export const LABELS = {
  needsSpec: 'needs-spec',
  needsPlan: 'needs-plan',
  specReady: 'spec:ready',
  specApproved: 'spec:approved',
  inPr: 'factory:in-pr',
  halted: 'factory:halted',
  /** Set only by the factory when every check is green and a human is pinged; removed on any red signal or new head. */
  ready: 'factory:ready',
  autofix: 'factory:autofix',
  noAutofix: 'factory:no-autofix',
  duplicate: 'duplicate',
  blocker: 'blocker',
  playtest: 'playtest',
  factoryChanges: 'factory:changes',
  // On the bulk-fix issue that collects non-blocking nits. Never agent-applied: the issue is opened by apply.
  nits: 'factory:nits',
  // Set while a PR waits on something a human or Lore must supply (see dependency.mjs). Integrated Unreal checks are held.
  awaitingLore: 'awaiting:lore',
  // Set on a parent issue once its work packages became sub-issues (decompose.mjs). A tracker: it closes with its children.
  decomposed: 'factory:decomposed',
  // On the weekly line-review report issue. Never agent-applied: the report is opened and upserted by apply. Never triaged.
  lineReview: 'factory:line-review',
};

export const KINDS = ['systems', 'content', 'story', 'bug', 'chore'];

/**
 * Repository permissions that may amend an issue (`/amend`): the same group GitHub lets add spec:approved.
 * `read` and `none` may not; a failed lookup counts as none.
 */
export const AMEND_ROLES = ['triage', 'write', 'maintain', 'admin'];

/** Labels an agent may apply. Gate labels (spec:approved) are human-only and never listed. */
export const AGENT_LABEL_ALLOW = [/^kind:/, /^area:/, /^priority:/, /^severity:/, /^blocker$/, /^playtest$/];

// Donor list kept as is: Cimmeria has no Content/Data/Story, docs/art-briefs or docs/story paths, so the originality status is never required (FR-37).
/** Paths whose changes wake the originality reviewer. */
export const ORIGINALITY_PATHS = [/^Content\/Data\/Story\//, /^docs\/art-briefs\//, /^docs\/story\//];

/** Runner setup: the scripts that register the self-hosted runner. Never carried in a checkpoint (brief §4.6, #60). */
export const RUNNER_CONFIG_PATHS = [/^scripts\/setup\//];

/** Paths that change the factory itself: its code, workflows, agents, hooks and runner setup. A PR touching them is flagged for closer human review. */
export const FACTORY_PATHS = [/^factory\//, /^\.github\//, /^plugins\/cimmeria-factory\//, /^\.claude\//, ...RUNNER_CONFIG_PATHS, /^tests\//, /^docs\/factory\.md$/, /^docs\/originality\//, /^package\.json$/, /^\.mcp\.json$/, /^CLAUDE\.md$/, /^AGENTS\.md$/];

// Donor list kept as is and live: routes.mjs and verify.mjs read it, and docs/** and root *.md/*.json files match it in Cimmeria (FR-37).
/** Paths whose tests are node:test (npm test), not Unreal: a PR touching only these is tested on a hosted runner. */
export const HARNESS_PATHS = [/^factory\//, /^plugins\//, /^scripts\/(?!unreal\/)/, /^tests\//, /^docs\//, /^\.github\//, /^\.claude\//, /^[^/]+\.(md|json)$/];

// Donor list kept as is: the donor's Unreal paths mostly do not exist in Cimmeria (Config/ does), so the perf status is mostly not required (FR-37).
/** Paths that can change frame time. A PR touching none of them is "not affected" without a build or capture. */
export const PERF_PATHS = [/^Source\//, /^Config\//, /^Plugins\//, /^Content\/(?!Data\/Story\/)/, /\.uproject$/, /^lore-manifest\.json$/, /^factory\/perf-budget\.json$/, /^scripts\/unreal\//];

/** Name of the CI workflow whose success wakes perf-sentinel. */
// Cimmeria: the donor workflow is named Factory CI; ours is ci (.github/workflows/test.yml) (FR-37).
export const CI_WORKFLOW_NAME = 'ci';

/** Commit-status contexts the factory sets on PRs. Make them required in branch protection. */
export const STATUS = {
  codeReview: 'factory/code-review',
  originality: 'factory/originality',
  perf: 'factory/perf',
  // Advisory: verify's evidence is proof for the human, never a stand-in for the tests. Do not make it required.
  verify: 'factory/verify',
  // The integrated Unreal checks: pending while a dependency is set ("Waiting on …"), success or failure otherwise.
  unreal: 'factory/unreal',
};

/**
 * External dependency kinds a PR can wait on. `lore`: a binary asset change is not yet in the CI Lore workspace.
 * Extension point: a `human` kind (a decision or action that is not Lore) would be added here with its own
 * clearing rule in dependency.mjs. Until then only `lore` is recorded; a label with no record is a generic wait.
 */
export const DEPENDENCY_KINDS = ['lore'];

/**
 * Verify is built but gated off. Its capture needs a game-side hook (fixed-step simulation, frame-indexed input
 * replay and shot capture) that does not exist yet: scripts/unreal/capture.ps1 refuses, so a woken verify could
 * only ever report "No evidence". While this is false: route ignores verify.requested, apply sends none, and the
 * ready ping does not wait for factory/verify. Turn it on only once the hook exists and is verified deterministic
 * (docs/factory.md#verify). Tests exercise the enabled path by passing `verifyEnabled: true` explicitly.
 */
export const VERIFY_ENABLED = false;

/**
 * Limits on the evidence verify publishes (screenshots and short GIFs). Enforced by apply, never trusted
 * from the agent. The release is one rolling prerelease; the tag must never match `v*` (that tag wakes
 * release-captain).
 */
export const EVIDENCE = {
  release: 'factory-evidence',
  pngBytes: 1.5 * 1024 * 1024,
  gifBytes: 6 * 1024 * 1024,
  gifSeconds: 8,
  gifFps: 12,
  gifWidth: 640,
  perPrFiles: 8,
  perPrBytes: 20 * 1024 * 1024,
};

/** Paths a capture can show: game code, config, plugins and game content (not story CSVs). */
export const VERIFY_PATHS = [/^Source\//, /^Config\//, /^Plugins\//, /^Content\/(?!Data\/Story\/)/];

/** The factory's own GitHub App bot login (the only bot actor the factory listens to). */
export function factoryBotLogin(env = process.env) {
  return env.FACTORY_BOT_LOGIN || null; // Cimmeria: no default; unset means no factory actor (D-FR5)
}

/** Logins whose pull requests the factory fixes by default: FACTORY_AUTOFIX_USERS only; FACTORY_REVIEWERS is not read (D-FR6). */
export function autofixUsers(env = process.env) {
  const list = env.FACTORY_AUTOFIX_USERS?.trim() || ''; // Cimmeria: no FACTORY_REVIEWERS fallback (D-FR6)
  return String(list).split(/[\s,]+/).map((s) => s.replace(/^@/, '').toLowerCase()).filter((s) => /^[a-z0-9-]+$/.test(s));
}

/**
 * Does the factory fix this pull request's review comments and builds on its own branch?
 * Opt out with `factory:no-autofix`. Otherwise yes for an authorized author, or when someone labelled it `factory:autofix`.
 */
export function autofixOn({ labels = [], author } = {}, env = process.env) {
  if (labels.includes(LABELS.noAutofix)) return false;
  return labels.includes(LABELS.autofix) || (Boolean(author) && autofixUsers(env).includes(String(author).toLowerCase()));
}

/**
 * The docs batch (docs/factory.md#docs-batch). docs-keeper runs once per batch, not per pull request: it diffs
 * main since the watermark, and its one pull request is always on DOCS_BRANCH, so only one can be open.
 */
export const DOCS_BRANCH = 'factory/docs';
/** The tracked file holding the last-documented main SHA. Only the docs pull request writes it. */
export const DOCS_WATERMARK = 'docs/.docs-watermark';
/** Code pull requests merged since the watermark that wake a docs run before the weekly schedule. */
export const DOCS_PR_THRESHOLD = 5;
/** A watermark this old (or older) wakes a docs run once at least one code pull request has merged. */
export const DOCS_MAX_AGE_DAYS = 7;
/** A first run (no usable watermark) diffs from the newest merged pull request within this many days. */
export const DOCS_FIRST_RUN_DAYS = 14;

// Preflight floors and budgets (#93). Read by factory/lib/infra.mjs and scripts/setup/preflight.ps1 (the PowerShell
// copy is the one the runner reads; keep both in step). Gigabytes of free space on the workspace drive (Unreal
// compile and derived data) and on any other drive the checks touch.
export const DISK_FLOOR_WORKSPACE_GB = 40;
export const DISK_FLOOR_OTHER_GB = 10;
/** Port probe timeout, seconds: the same as ensure-mcp.ps1. */
export const PROBE_TIMEOUT_S = 5;
/** Stage 0 (before checkout) budget and whole-preflight budget, seconds. A preflight over the kill limit is workspace_corrupt. */
export const PREFLIGHT_BUDGET_S = 30;
export const PREFLIGHT_KILL_S = 60;

// Incremental review (#122, docs/factory.md#incremental-review). Part 1 only defines the rules: nothing reads
// these yet, so every review round is full and runtime behaviour is unchanged while the switch is off.
/** Off in Cimmeria (D-FR7). */
export const INCREMENTAL_REVIEW_ENABLED = false; // Cimmeria: full review only (D-FR7)
/** Fraction of incremental rounds that also get a shadow full review, so missed findings can be counted. 0 = none. */
export const INCREMENTAL_AUDIT_RATE = 0;
/**
 * Escalation sizes, measured on the PR's own change since the last full review (added plus deleted lines, changed
 * files). Starting values, not tuned: a round over any one of them is a full review.
 */
export const INCREMENTAL_THRESHOLDS = { lines: 300, files: 10, baselinePercent: 0.5 };
/**
 * Paths whose change forces a full review: trust and architecture boundaries (the factory itself, workflows, agent
 * settings, repo rules, runner and build tooling, DB scripts). Globs: `**` any depth, `*` one segment (C16).
 * Decides incremental against full review only; inert while INCREMENTAL_REVIEW_ENABLED is false (L1).
 */
export const REVIEW_BOUNDARY_PATHS = [
  'factory/**',
  '.github/**',
  '.claude/**',
  'CLAUDE.md',
  'AGENTS.md',
  'tools/ci-runners/**',
  'tools/build-lane/**',
  'tools/docs-gen/**',
  'tools/agent-skills/**',
  'db/scripts/**',
];
/** Caps on the incremental prompt (#122 table): previous comments, characters per comment, carried rules, failing test names. */
export const INCREMENTAL_LIMITS = { previousComments: 30, commentChars: 1500, contractRules: 40, failingTests: 40 };

// Decomposition of oversized work (#92, docs/factory.md#decomposition). The architect sizes its plan; these numbers
// decide when a plan must split and what a package may cost. Starting values, not calibrated against run.json.
export const DECOMPOSITION = {
  /** An estimate above this must set decomposition_required (about two thirds of cpp-implementer's maxTurns of 120). */
  decomposeAboveTurns: 80,
  /** Each package must fit one agent run with headroom. */
  packageMaxTurns: 60,
  /** Package counts when a decomposition is required (the schema cap). */
  minPackages: 2,
  maxPackages: 8,
  /** Field limits the validator enforces on top of the schema (the schema carries the same numbers for the agent). */
  titleMax: 100,
  scopeMax: 1500,
  acceptanceMax: 8,
  acceptanceLineMax: 300,
  rationaleMax: 500,
  /** Children created per approval (the schema cap, so a bad plan cannot flood the tracker). */
  childrenPerApproval: 8,
};
