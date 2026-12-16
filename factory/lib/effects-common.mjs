// Declarations split out of effects.mjs to stay under the 700-line cap (L2). No behavior change.

import { LABELS, AGENT_LABEL_ALLOW, MAX_HOPS, DOCS_BRANCH } from './config.mjs';
import { newRecord, whoActsFor } from './dependency.mjs';
import { marker } from './hop.mjs';

/** The Lore wait a content-builder PR starts in: named assets, and who acts (FACTORY_REVIEWERS as the fallback). */
export function loreRecord(assets) {
  const reviewers = (process.env.FACTORY_REVIEWERS ?? '').split(/[\s,]+/).filter(Boolean).map((h) => h.replace(/^@/, ''));
  const w = whoActsFor('lore', { assets, reviewers });
  return newRecord({ kind: 'lore', waitingFor: w.waitingFor, whoActs: w.whoActs, assets });
}

export const signed = (text, hop, agent) => `${text.trim()}\n\n<sub>cimmeria-factory · ${agent} · hop ${hop}/${MAX_HOPS}</sub>\n${marker(hop, agent)}`;

export const IMPLEMENTER_FOR = { systems: 'cpp-implementer', bug: 'cpp-implementer', content: 'content-builder', story: 'story-writer', chore: 'cpp-implementer' };
export function nextSteps(lines, hop) {
  const items = lines.filter(Boolean);
  if (!items.length) return '';
  const last = hop >= MAX_HOPS && items.some((l) => l.startsWith('🤖')) ? `\n- ⚠️ This was step ${hop}/${MAX_HOPS} without a person: the next automatic step will halt the chain until someone removes \`${LABELS.halted}\`.` : '';
  return `\n\n**Next steps**\n${items.map((l) => `- ${l}`).join('\n')}${last}`;
}

/** Agent-proposed labels, filtered to the allowlist. Gate labels can never pass. */
export function allowedLabels(labels) {
  return [...new Set(labels.map((l) => l.trim()).filter((l) => AGENT_LABEL_ALLOW.some((re) => re.test(l))))];
}

/** Branch names agents may push: factory/<something>, no traversal or odd refs. */
export function isFactoryBranch(name) {
  return /^factory\/[A-Za-z0-9._\/-]{1,100}$/.test(name) && !name.includes('..') && !name.endsWith('.lock') && !name.endsWith('/');
}

export const IMPLEMENTERS = ['cpp-implementer', 'content-builder', 'story-writer', 'nit-sweeper'];

/**
 * How a push lands. A pull request's branch and a sweep's branch only ever fast-forward: a push that
 * would rewrite history is refused, so a human-visible commit is never replaced. Other branches are new
 * (an implementer's issue branch) and may be replaced under a lease.
 */
export const pushMode = (agent, subject = {}) => (subject.type === 'pr' || agent === 'nit-sweeper' ? 'ff' : 'lease');

/** Branches the factory never pushes to, even for an opted-in pull request. */
const PROTECTED_BRANCHES = new Set(['main', 'master', 'HEAD']);

/** A plausible git branch name from an event (a human's head ref): no traversal, no odd refs. */
const isBranchName = (name) => typeof name === 'string' && /^[A-Za-z0-9._\/-]{1,200}$/.test(name) && !name.includes('..') && !name.startsWith('-') && !name.endsWith('.lock') && !name.endsWith('/');

/**
 * What an agent's run may push, or null: `local` is the branch the agent committed on, `remote` the
 * branch the factory pushes it to. The factory pushes factory/ branches, and the head of a pull request
 * its owner opted in with `factory:autofix` (`subject.autofix`, set from the live label), never main.
 * - Implementers push the factory/ branch they made, or, fixing review comments, the PR's own head.
 * - test-engineer and build-doctor push to the PR's head when it is a factory/ branch. On a human's
 *   branch they push factory/pr-<n>-tests (or -fix) instead, and the factory opens a PR into it
 *   (`newPrInto`), so the human decides whether to take the commits.
 */
export function pushPlan(agent, out, subject = {}) {
  let local = null;
  let remote = null;
  if (IMPLEMENTERS.includes(agent) && out.status === 'ready') {
    local = remote = subject.type === 'pr' ? subject.headRef : out.branch;
  } else if (agent === 'review-fixer' && out.status === 'ready' && subject.autofix === true && subject.type === 'pr') {
    local = remote = subject.headRef;
  } else if (agent === 'docs-keeper' && out.status === 'ready' && out.branch === DOCS_BRANCH) {
    // The docs batch has no pull request to fix: its one branch is factory/docs, and only one of its pull requests is open at a time.
    local = remote = DOCS_BRANCH;
  } else if ((agent === 'test-engineer' && out.committed) || (agent === 'build-doctor' && out.fixed)) {
    if (!isBranchName(subject.headRef) || !Number.isInteger(subject.number)) return null;
    local = subject.headRef;
    remote = (isFactoryBranch(local) && subject.noAutofix !== true) || subject.autofix === true ? local : `factory/pr-${subject.number}-${agent === 'test-engineer' ? 'tests' : 'fix'}`;
  }
  if (!local || !remote) return null;
  const optedIn = subject.autofix === true && local === remote && isBranchName(remote) && !PROTECTED_BRANCHES.has(remote);
  if (!isFactoryBranch(remote) && !optedIn) return null;
  return { local, remote, newPrInto: remote !== local ? local : null };
}

/** The branch an agent's run pushes to, or null. */
export const pushTarget = (agent, out, subject) => pushPlan(agent, out, subject)?.remote ?? null;
