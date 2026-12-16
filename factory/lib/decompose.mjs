// Decomposition executor (#92): after a human approves a decomposed plan, create one native sub-issue per work
// package, in dependency order, and link them. Runs only in the apply lane (default-branch code, App token). No agent.
//
// GitHub endpoints used for the native links. They are NOT yet verified against the live API (the brief asks for
// that before merge); each call is wrapped so a failure falls back to a plain "Depends on" line and never fails the job:
//   sub-issues:  POST /repos/{repo}/issues/{n}/sub_issues          body { sub_issue_id: <database id of the child> }
//                GET  /repos/{repo}/issues/{n}/sub_issues
//   blocked by:  POST /repos/{repo}/issues/{n}/dependencies/blocked_by   body { issue_id: <database id of the blocker> }
//                GET  /repos/{repo}/issues/{n}/dependencies/blocked_by

import { DECOMPOSITION, LABELS, factoryBotLogin } from './config.mjs';
import { BRIEF_HEADING, PLAN_HEADING, latestPinRecord, sha256 } from './contract.mjs';
import { issueContext } from './github.mjs';
import { orderedPackages, packageMarker, packageMarkerOf, planBlockOf, validatePlan } from './packages.mjs';

const PLAN_MARKER = (sha) => `<!-- cimmeria-factory:decomposition plan=${sha} -->`;
const NOTICE_MARKER = (sha) => `<!-- cimmeria-factory:decomposition-notice plan=${sha} -->`;

/** The parent's single kind:* and its area:* labels, which every child inherits. */
export function inheritedLabels(parentLabels) {
  const kinds = (parentLabels ?? []).filter((l) => l.startsWith('kind:'));
  const areas = (parentLabels ?? []).filter((l) => l.startsWith('area:'));
  return { kind: kinds[0] ?? null, areas, ok: kinds.length === 1 };
}

/** The plan comment this approval pinned: the pin names its id and hash; the body must still match. */
export function pinnedPlan(parent) {
  const rec = latestPinRecord(parent);
  if (!rec?.pin?.plan) return { error: 'no plan is pinned on this issue' };
  const c = (parent.comments ?? []).find((m) => m.id === rec.pin.plan.id);
  if (!c) return { error: `the pinned plan comment ${rec.pin.plan.id} is gone` };
  const sha = sha256(c.body);
  if (sha !== rec.pin.plan.sha256) return { error: 'the pinned plan comment was edited after approval' };
  return { id: c.id, sha256: sha, body: c.body, author: c.author };
}

/** Open and closed native blockers of an issue. Returns { open: [numbers] } or { error }. Read-only. */
export async function blockersOf(gh, number) {
  try {
    const list = await gh.req('GET', `/repos/{repo}/issues/${number}/dependencies/blocked_by`);
    return { open: (Array.isArray(list) ? list : []).filter((i) => i.state === 'open').map((i) => i.number) };
  } catch (err) {
    return { error: err.message };
  }
}

/**
 * The children this parent already has: issues whose hidden package marker names this parent. Searched by the
 * parent's kind label, which every child inherits, so the search stays small.
 */
export async function existingChildren(gh, parentNumber, kindLabel, bot = factoryBotLogin()) {
  const q = kindLabel ? `&labels=${encodeURIComponent(kindLabel)}` : '';
  const list = await gh.paged(`/repos/{repo}/issues?state=all${q}`);
  const out = [];
  for (const i of list) {
    if (i.pull_request) continue;
    // Only the bot's issues count as children: a human's issue that copies the marker is not one of ours to adopt or to report on.
    const m = packageMarkerOf(i.body, i.user?.login, bot);
    if (!m || m.parent !== parentNumber) continue;
    const comments = await gh.paged(`/repos/{repo}/issues/${i.number}/comments`);
    out.push({ number: i.number, id: i.id, title: i.title, state: i.state, labels: (i.labels ?? []).map((l) => (typeof l === 'string' ? l : l.name)), body: i.body ?? '', marker: m, comments: comments.map((c) => ({ id: c.id, body: c.body ?? '' })) });
  }
  return out;
}

export function childTitle(parent, pkg) {
  return `${parent.title} — ${pkg.id}: ${pkg.title}`;
}

export function childBody({ parent, pkg, planUrl, plan }) {
  const acceptance = pkg.acceptance.map((a) => `- ${a}`).join('\n');
  return [
    `Work package ${pkg.id} of #${parent.number} (${parent.title}), planned by the factory from the approved plan: ${planUrl}.`,
    '',
    '## Scope',
    pkg.scope,
    '',
    '## Acceptance',
    acceptance,
    '',
    `Approve this package with \`${LABELS.specApproved}\` once its blockers have merged.`,
    '',
    packageMarker({ parent: parent.number, id: pkg.id, plan }),
  ].join('\n');
}

export function briefComment({ parent, pkg }) {
  return [
    '## Design brief',
    '',
    `**Goal:** ${pkg.title}, part of #${parent.number} (${parent.title}).`,
    '',
    `**Scope:** ${pkg.scope}`,
    '',
    '**Acceptance:**',
    ...pkg.acceptance.map((a) => `- ${a}`),
  ].join('\n');
}

export function moduleComment({ parent, pkg, planUrl }) {
  return [
    '## Module plan',
    '',
    pkg.scope,
    '',
    `Parent plan: ${planUrl}. This package is one of several; see the parent for the full plan.`,
    '',
    '**Acceptance:**',
    ...pkg.acceptance.map((a) => `- ${a}`),
  ].join('\n');
}

/**
 * Create and link the children of a decomposed, approved plan.
 * @param gh client (github.mjs client)
 * @param opts.issue parent issue number
 * @param opts.dryRun when true, no write is made; `actions` lists what would be written
 * @returns {Promise<{ ok: boolean, refused?: string, actions: string[], children: object[], failures: string[], notice?: string }>}
 */
export async function decompose(gh, { issue, dryRun = false, bot = factoryBotLogin() } = {}) {
  const actions = [];
  const failures = [];
  const parent = await issueContext(gh, issue);
  const refuse = (refused) => ({ ok: false, refused, actions, children: [], failures });

  const pinned = pinnedPlan(parent);
  if (pinned.error) return refuse(pinned.error);
  const planBlock = planBlockOf({ body: pinned.body, author: pinned.author }, bot);
  if (planBlock.error) return refuse(planBlock.error);
  const parsed = planBlock.block;
  if (!parsed?.execution) return refuse('the pinned plan has no work-packages block');
  const check = validatePlan(parsed.execution, parsed.work_packages);
  if (!check.decomposed) return refuse('the pinned plan is not decomposed');
  if (!check.ok) return refuse(`the decomposition is invalid (${check.failures.map((f) => `${f.rule}: ${f.message}`).join('; ')})`);
  if (check.order.length > DECOMPOSITION.childrenPerApproval) return refuse(`${check.order.length} packages is over the cap of ${DECOMPOSITION.childrenPerApproval}`);

  const labels = inheritedLabels(parent.labels);
  if (!labels.ok) return refuse('the parent needs exactly one kind:* label');
  const ordered = orderedPackages(parsed.work_packages, check.order);
  const planUrl = `https://github.com/${gh.repo}/issues/${issue}#issuecomment-${pinned.id}`;
  const planSha = pinned.sha256;

  // What already exists. A child from another plan, or one whose package is gone, means the plan changed: say so once, create nothing.
  const kids = await existingChildren(gh, issue, labels.kind, bot);
  const ids = new Set(ordered.map((p) => p.id));
  const stale = kids.filter((k) => k.marker.plan !== planSha || !ids.has(k.marker.id));
  if (stale.length) {
    const notice = `The plan changed after ${kids.length} sub-issue(s) were created (${stale.map((k) => `#${k.number} ${k.marker.id}`).join(', ')} no longer match the approved plan). Nothing was created or changed. Re-check the children by hand.`;
    if (!parent.comments.some((c) => c.body.includes(NOTICE_MARKER(planSha)))) {
      actions.push(`comment #${issue}: plan changed notice`);
      if (!dryRun) await gh.req('POST', `/repos/{repo}/issues/${issue}/comments`, { body: `${notice}\n\n${NOTICE_MARKER(planSha)}` });
    }
    return { ok: false, refused: 'the plan changed after sub-issues were created', actions, children: kids, failures, notice };
  }

  const byId = new Map(kids.map((k) => [k.marker.id, k]));
  const children = [];
  // Create what is missing, in dependency order. Titles and bodies come from the plan, never from the model's prose outside it.
  for (const pkg of ordered) {
    let child = byId.get(pkg.id);
    if (!child) {
      const labelsWanted = [labels.kind, ...labels.areas, LABELS.specReady];
      const title = childTitle(parent, pkg);
      const body = childBody({ parent, pkg, planUrl, plan: planSha });
      actions.push(`create #? ${title} [${labelsWanted.join(', ')}]`);
      if (dryRun) {
        child = { number: null, id: null, title, labels: labelsWanted, body, marker: { parent: issue, id: pkg.id, plan: planSha }, created: true };
      } else {
        const made = await gh.req('POST', '/repos/{repo}/issues', { title, body, labels: labelsWanted });
        child = { number: made.number, id: made.id, title, labels: labelsWanted, body, marker: { parent: issue, id: pkg.id, plan: planSha }, created: true };
      }
      children.push(child);
      byId.set(pkg.id, child);
    } else {
      children.push(child);
    }
    // Repair what is missing on the child (a retry after a partial failure). Never duplicates: each comment is checked first.
    const current = child.comments ?? [];
    const hasBrief = current.some((c) => BRIEF_HEADING.test(c.body));
    const hasModule = current.some((c) => PLAN_HEADING.test(c.body));
    if (!hasBrief) {
      actions.push(`comment on ${child.number ?? 'new'} ${pkg.id}: design brief`);
      if (!dryRun) await gh.req('POST', `/repos/{repo}/issues/${child.number}/comments`, { body: briefComment({ parent, pkg }) });
    }
    if (labels.kind === 'kind:systems' && !hasModule) {
      actions.push(`comment on ${child.number ?? 'new'} ${pkg.id}: module plan`);
      if (!dryRun) await gh.req('POST', `/repos/{repo}/issues/${child.number}/comments`, { body: moduleComment({ parent, pkg, planUrl }) });
    }
    const missingLabels = [labels.kind, ...labels.areas, LABELS.specReady].filter((l) => l && !(child.labels ?? []).includes(l));
    if (!child.created && missingLabels.length) {
      actions.push(`labels on #${child.number} ${pkg.id}: ${missingLabels.join(', ')}`);
      if (!dryRun) await gh.req('POST', `/repos/{repo}/issues/${child.number}/labels`, { labels: missingLabels });
    }
  }

  // Native links: sub-issue of the parent, then "blocked by" for each depends_on edge. A failure records and falls back to text.
  const subs = await readSubIssues(gh, issue, dryRun);
  const linkFailed = new Map();
  for (const pkg of ordered) {
    const child = byId.get(pkg.id);
    if (!child.number) { // dry run: the number is not known yet
      actions.push(`sub-issue of #${issue}: ${pkg.id}`);
      for (const dep of pkg.depends_on ?? []) actions.push(`blocked by: ${pkg.id} blocked by ${dep}`);
      continue;
    }
    if (!subs.has(child.number) && !dryRun) {
      try {
        actions.push(`sub-issue of #${issue}: #${child.number}`);
        await gh.req('POST', `/repos/{repo}/issues/${issue}/sub_issues`, { sub_issue_id: child.id });
      } catch (err) {
        failures.push(`sub-issue #${child.number} of #${issue}: ${err.message}`);
      }
    } else if (!subs.has(child.number)) {
      actions.push(`sub-issue of #${issue}: #${child.number}`);
    }
  }
  for (const pkg of ordered) {
    const child = byId.get(pkg.id);
    const deps = (pkg.depends_on ?? []).map((d) => byId.get(d)).filter(Boolean);
    if (!deps.length) continue;
    if (!child.number) continue; // dry run already listed the edges above
    let existing;
    try {
      existing = dryRun ? new Set() : new Set(((await gh.req('GET', `/repos/{repo}/issues/${child.number}/dependencies/blocked_by`)) ?? []).map((i) => i.id));
    } catch (err) {
      failures.push(`blocked-by read #${child.number}: ${err.message}`);
      existing = null;
    }
    let linkedAll = existing !== null;
    for (const dep of deps) {
      if (existing?.has(dep.id)) continue;
      if (dryRun) { actions.push(`blocked by: #${child.number} blocked by #${dep.number}`); continue; }
      try {
        actions.push(`blocked by: #${child.number} blocked by #${dep.number}`);
        await gh.req('POST', `/repos/{repo}/issues/${child.number}/dependencies/blocked_by`, { issue_id: dep.id });
      } catch (err) {
        linkedAll = false;
        failures.push(`blocked-by #${child.number} on #${dep.number}: ${err.message}`);
      }
    }
    if (!linkedAll || existing === null) linkFailed.set(child, deps);
  }
  // Text fallback: a plain "Depends on" line, added once, on each child whose native links failed.
  for (const [child, deps] of linkFailed) {
    if (!child.number || dryRun) continue;
    if (/^Depends on /m.test(child.body)) continue;
    const line = `Depends on ${deps.map((d) => `#${d.number}`).join(', ')}`;
    actions.push(`body #${child.number}: ${line}`);
    try {
      await gh.req('PATCH', `/repos/{repo}/issues/${child.number}`, { body: `${child.body}\n\n${line}` });
    } catch (err) {
      failures.push(`text fallback #${child.number}: ${err.message}`);
    }
  }

  // The parent: one listing comment and the tracker label. Skipped when the listing is already there.
  if (!parent.comments.some((c) => c.body.includes(PLAN_MARKER(planSha)))) {
    const lines = ordered.map((pkg) => {
      const child = byId.get(pkg.id);
      const ref = child.number ? `#${child.number}` : `(new ${pkg.id})`;
      const deps = (pkg.depends_on ?? []).length ? ` — depends on ${pkg.depends_on.map((d) => { const c = byId.get(d); return c?.number ? `#${c.number}` : d; }).join(', ')}` : '';
      return `${children.indexOf(child) + 1}. ${ref} ${pkg.id}: ${pkg.title}${deps}`;
    });
    const body = [`Decomposed into ${ordered.length} sub-issues, in order. Each is approved on its own with \`${LABELS.specApproved}\`; a child waits for its blockers.`, '', ...lines, '', PLAN_MARKER(planSha)].join('\n');
    actions.push(`comment #${issue}: decomposition listing`);
    if (!dryRun) await gh.req('POST', `/repos/{repo}/issues/${issue}/comments`, { body });
  }
  if (!parent.labels.includes(LABELS.decomposed)) {
    actions.push(`label #${issue}: ${LABELS.decomposed}`);
    if (!dryRun) await gh.req('POST', `/repos/{repo}/issues/${issue}/labels`, { labels: [LABELS.decomposed] });
  }

  return { ok: true, actions, children: children.map((c) => ({ number: c.number, id: c.id, title: c.title, marker: c.marker })), failures };
}

/** Children already attached as sub-issues of the parent (a set of numbers). Empty on a dry run or a read failure. */
async function readSubIssues(gh, issue, dryRun) {
  if (dryRun) return new Set();
  try {
    return new Set(((await gh.paged(`/repos/{repo}/issues/${issue}/sub_issues`)) ?? []).map((i) => i.number));
  } catch {
    return new Set();
  }
}

