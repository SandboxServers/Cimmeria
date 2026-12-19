// The approved contract: the design brief, module plan and any `/amend` amendments an implementation is held to.
//
// When a human adds spec:approved, the route job pins the brief and plan comments by id and SHA-256, and the
// amendments a project member wrote as `/amend` comments, in a comment of its own. Every later run on that
// issue, or on a pull request that implements it (implementer, tests, review fixes, build fixes, code review),
// gets those comments in full, checked against the pin. If a pinned comment is gone or was edited after
// approval, the run stops with a reason instead of working from a contract nobody approved.

import { createHash } from 'node:crypto';
import { factoryBotLogin, AMEND_ROLES } from './config.mjs';

export const BRIEF_HEADING = /^## Design brief[ \t]*$/m;
export const PLAN_HEADING = /^## Module plan[ \t]*$/m;
export const AMEND_RE = /^\/amend(?:[ \t]|$)/;
export const WITHDRAW_RE = /^\/withdraw(?:[ \t]|$)/;
export const AMEND_MAX_COUNT = 10;
export const AMEND_MAX_PINNED = 20;
export const AMEND_MAX_CHARS = 8000;
/** A header line in an amendment: `supersedes: <comment id>` or `supersedes: <comment id>, item <N>`. */
export const SUPERSEDE_RE = /^supersedes:[ \t]*(\d+)(?:[ \t]*,[ \t]*item[ \t]+(\d+))?[ \t]*$/i;
/** A numbered item line: `1.`, `1)`, `1:` or `Item 1`, indented at most three spaces. */
const ITEM_RE = /^ {0,3}(?:item[ \t]+(\d+)[.:)]?|(\d+)[.):])(?=[ \t]|$)/i;
export const AMENDMENTS_HEADING = /^## Amendments[ \t]*$/m;
const PIN_RE = /<!--\s*cimmeria-factory:contract\s+brief=(\d+):([0-9a-f]{64})\s+plan=(?:(\d+):([0-9a-f]{64})|none)(?:\s+amend=(none|\d+:[0-9a-f]{64}(?:,\d+:[0-9a-f]{64})*))?\s*-->/;

const MEMBER_ROLES = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);
const projectVoice = (c, bot) => MEMBER_ROLES.has(c?.association) || c?.author === bot;

export const sha256 = (text) => createHash('sha256').update(String(text ?? ''), 'utf8').digest('hex');

/** First line of a comment, without a trailing carriage return (CRLF comments from web and API clients). */
const firstLine = (body) => String(body ?? '').split(/\r?\n/, 1)[0];

/** A bot's comment: the factory's own login, any `[bot]` login, or a GitHub account of type Bot. */
export const isBotComment = (c, bot = factoryBotLogin()) => c?.author === bot || c?.authorType === 'Bot' || /\[bot\]$/.test(c?.author ?? '');

/** The first line is exactly `/amend` (case-sensitive, nothing before it), optionally followed by text. */
export const isAmendment = (body) => AMEND_RE.test(firstLine(body));
export const isWithdrawn = (body) => WITHDRAW_RE.test(firstLine(body));

/** The requirement an amendment states: the rest of its first line, then the body below. '' when there is none. */
export function amendmentText(body) {
  const s = String(body ?? '');
  const head = firstLine(s).replace(/^\/amend/, '').trim();
  const rest = s.split(/\r?\n/).slice(1).join('\n').trim();
  return [head, rest].filter(Boolean).join('\n');
}

/**
 * The supersession edges an amendment declares. Only the header block counts: the first line and the lines below
 * it up to the first blank line. A quoted line (`>`) is never a header. Each edge is `{ target, item }`, where item
 * is null for the whole amendment; a line that starts `supersedes:` but does not parse is `{ target: null,
 * item: null, malformed: line }`, so it is refused rather than silently ignored.
 */
export function supersedesOf(body) {
  const lines = String(body ?? '').split(/\r?\n/);
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = (i === 0 ? lines[i].replace(/^\/amend/, '') : lines[i]).trim();
    if (i > 0 && line === '') break;
    if (!/^supersedes\s*:/i.test(line)) continue;
    const m = SUPERSEDE_RE.exec(line);
    out.push(m ? { target: Number(m[1]), item: m[2] ? Number(m[2]) : null } : { target: null, item: null, malformed: line });
  }
  return out;
}

/**
 * The numbered items in an amendment body: Map of item number to `{ from, to }` line indexes (to is exclusive).
 * An item runs to the next item line, or to the end of the body. Text above the first item is not an item.
 */
export function amendmentItems(body) {
  const lines = String(body ?? '').split(/\r?\n/);
  const starts = [];
  lines.forEach((line, i) => {
    if (i === 0) return;
    const m = ITEM_RE.exec(line);
    if (m) starts.push({ n: Number(m[1] ?? m[2]), from: i });
  });
  const items = new Map();
  starts.forEach((s, k) => {
    if (!items.has(s.n)) items.set(s.n, { from: s.from, to: k + 1 < starts.length ? starts[k + 1].from : lines.length });
  });
  return items;
}

/**
 * The amendment body as a run sees it: each superseded item replaced by a placeholder line, so superseded text
 * is never shown as a requirement. `supersededItems` maps item number to the superseding comment id.
 */
export function renderAmendmentBody(body, supersededItems = {}) {
  const lines = String(body ?? '').split(/\r?\n/);
  const items = amendmentItems(body);
  const placeholder = new Map();
  const hidden = new Set();
  for (const [key, by] of Object.entries(supersededItems)) {
    const span = items.get(Number(key));
    if (!span) continue;
    placeholder.set(span.from, `[Item ${Number(key)} superseded by amendment ${Number(by)}]`);
    for (let j = span.from; j < span.to; j += 1) hidden.add(j);
  }
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (placeholder.has(i)) out.push(placeholder.get(i));
    else if (!hidden.has(i)) out.push(lines[i]);
  }
  return out.join('\n');
}

/**
 * The effective set of accepted amendments after supersession. Pure.
 * - `accepted`: amendments in comment order, each with id, body.
 * - A `supersedes:` edge from an accepted amendment applies to an earlier accepted amendment (whole or one item).
 *   Superseding is never undone: a later edge onto a superseded target is a no-op, not a revival.
 * - `comments` (optional): the issue's comments. When given, a target must be on the issue, so an edge to a
 *   missing or non-amendment comment is invalid. Without it (a pinned re-check) an unknown target is a no-op.
 * - `withdrawn` and `ignored` targets are no-ops: they are not part of the contract.
 * @returns {{ active: object[], superseded: {by, target, item}[], invalid: {by, target, item, reason}[],
 *   noop: {by, target, item, reason}[] }}
 *   `active` is the accepted amendments not superseded as a whole. One with superseded items carries
 *   `supersededItems` ({ [item]: by }); the others are returned unchanged.
 *   `invalid` refuses approval; `noop` is listed and changes nothing.
 */
export function effectiveAmendments(accepted, { comments = null, withdrawn = [], ignored = [] } = {}) {
  const order = new Map(accepted.map((a, i) => [Number(a.id), i]));
  const onIssue = comments ? new Set((comments ?? []).map((c) => Number(c.id))) : null;
  const gone = new Set(withdrawn.map((w) => Number(w.id)));
  const skipped = new Set(ignored.map((i) => Number(i.id)));
  const state = new Map(accepted.map((a) => [Number(a.id), { whole: null, items: {} }]));
  const superseded = [];
  const invalid = [];
  const noop = [];
  for (const x of accepted) {
    const by = Number(x.id);
    for (const e of supersedesOf(x.body)) {
      const edge = { by, target: e.target, item: e.item ?? null };
      if ('malformed' in e) { invalid.push({ by, target: null, item: null, reason: `unreadable supersedes line: ${defang(e.malformed, 60)}` }); continue; }
      const t = e.target;
      if (t === by) { invalid.push({ ...edge, reason: 'an amendment cannot supersede itself' }); continue; }
      if (onIssue && !onIssue.has(t)) { invalid.push({ ...edge, reason: `comment ${t} is not on this issue` }); continue; }
      if (state.has(t)) {
        if (order.get(t) > order.get(by)) { invalid.push({ ...edge, reason: `comment ${t} comes after this amendment; supersede an earlier one` }); continue; }
        const s = state.get(t);
        if (s.whole) { noop.push({ ...edge, reason: `comment ${t} is already superseded by comment ${s.whole}` }); continue; }
        if (e.item === null) {
          s.whole = by;
          superseded.push({ by, target: t, item: null });
          continue;
        }
        if (!amendmentItems(accepted[order.get(t)].body).has(e.item)) { invalid.push({ ...edge, reason: `comment ${t} has no item ${e.item}` }); continue; }
        if (s.items[e.item]) { noop.push({ ...edge, reason: `item ${e.item} of comment ${t} is already superseded by comment ${s.items[e.item]}` }); continue; }
        s.items[e.item] = by;
        superseded.push({ by, target: t, item: e.item });
        continue;
      }
      if (gone.has(t)) { noop.push({ ...edge, reason: `comment ${t} was withdrawn, so it is not part of the contract` }); continue; }
      if (skipped.has(t)) { noop.push({ ...edge, reason: `comment ${t} is not part of the contract` }); continue; }
      if (onIssue) { invalid.push({ ...edge, reason: `comment ${t} is not an amendment` }); continue; }
      noop.push({ ...edge, reason: `comment ${t} is not an amendment on this issue` });
    }
  }
  const active = accepted
    .filter((a) => !state.get(Number(a.id)).whole)
    .map((a) => {
      const items = state.get(Number(a.id)).items;
      return Object.keys(items).length ? { ...a, supersededItems: { ...items } } : a;
    });
  return { active, superseded, invalid, noop };
}

/** The line a refused approval posts: every edge that cannot be applied, with the comment it came from. */
export function refusalForEdges(invalid) {
  const rows = invalid.map((e) => `amendment ${Number(e.by)}: ${e.reason}`).join('; ');
  return `${invalid.length} supersedes line(s) cannot be applied (${rows})`;
}

/**
 * Associations that mark a clear outsider. Association alone never grants authority; it only drops these before
 * the live permission check. Every other association (OWNER, MEMBER, COLLABORATOR, NONE, or one the App cannot
 * see for an org member) reaches the live check, which is the only authority.
 */
export const OUTSIDER_ROLES = new Set(['FIRST_TIMER', 'FIRST_TIME_CONTRIBUTOR']);
export const isClearOutsider = (c) => OUTSIDER_ROLES.has(c?.association);

/**
 * Who may be asked for a live permission check: the author of a `/amend` or `/withdraw`, unless a bot or a clear
 * outsider. Bots and outsiders never reach GitHub.
 */
export const permissionCandidate = (c, bot = factoryBotLogin()) => Boolean(c?.author) && (isAmendment(c.body) || isWithdrawn(c.body)) && !isBotComment(c, bot) && !isClearOutsider(c);

/**
 * A canAmend answer: a live permission verdict `{ allowed, permission }`, or a plain boolean. A boolean names no
 * permission, so its reason says only `below triage`.
 */
const verdictOf = (v) => (typeof v === 'boolean' ? { allowed: v, permission: null } : { allowed: v?.allowed === true, permission: v?.permission ?? null });
const belowTriage = (permission) => (permission ? `below triage (permission: ${permission})` : 'below triage');

/**
 * The amendments on an issue, and why each other `/amend` is not one. Pure: the caller resolves `canAmend`
 * (a live permission lookup, fail closed) and passes it in.
 * @param context  issueContext() result: comments carry id, author, authorType, association, body
 * @param opts.canAmend  (comment) => boolean | { allowed, permission }; default false (fail closed). The
 *   object form is the live answer from resolveAmendPermissions; its permission names the reason.
 * @param opts.bot  the factory bot's login
 * @param opts.isPullRequest  a pull request thread: every `/amend` is ignored there
 * @returns {{ amendments: {id, author, sha256, body, text}[], ignored: {id, author, reason, notify, association?}[],
 *   withdrawn: {id, author}[], overLimit: string|null, effective: ReturnType<typeof effectiveAmendments> }}
 *   `effective` applies `supersedes:` lines among the accepted amendments. `effective.invalid` refuses approval.
 *   `overLimit` counts the active amendments (10) and every pinned one, superseded included (20).
 *   `ignored` reasons: bot, not a project member, below triage (permission: X), empty, on a pull request.
 *   `association` is set on the two reasons the association or permission decided (not a project member, below
 *   triage): the association the REST list showed, so a notice and the job summary can name it.
 *   A `/withdraw` counts from an author who is not a bot or a clear outsider and whose live permission allows it.
 *   `overLimit` names what is over the limit; nothing is truncated to fit.
 */
export function findAmendments(context, { canAmend = () => false, bot = factoryBotLogin(), isPullRequest = false } = {}) {
  const out = { amendments: [], ignored: [], withdrawn: [], overLimit: null };
  for (const c of context?.comments ?? []) {
    const body = String(c.body ?? '');
    const ignore = (reason, notify, gate = false) => out.ignored.push({ id: c.id, author: c.author, reason, notify, ...(gate ? { association: c.association ?? null } : {}) });
    if (isWithdrawn(body)) {
      if (!isBotComment(c, bot) && !isClearOutsider(c) && verdictOf(canAmend(c)).allowed) out.withdrawn.push({ id: c.id, author: c.author });
      continue;
    }
    if (!isAmendment(body)) continue;
    if (isPullRequest) { ignore('on a pull request', false); continue; }
    if (isBotComment(c, bot)) { ignore('bot', false); continue; }
    if (isClearOutsider(c)) { ignore('not a project member', true, true); continue; }
    const verdict = verdictOf(canAmend(c));
    if (!verdict.allowed) { ignore(belowTriage(verdict.permission), true, true); continue; }
    if (!amendmentText(body)) { ignore('empty', true); continue; }
    out.amendments.push({ id: c.id, author: c.author, sha256: sha256(body), body, text: amendmentText(body) });
  }
  out.effective = effectiveAmendments(out.amendments, { comments: context?.comments ?? null, withdrawn: out.withdrawn, ignored: out.ignored });
  const problems = [];
  const active = out.effective.active.length;
  const hidden = out.amendments.length - active;
  if (active > AMEND_MAX_COUNT) problems.push(`the issue has ${active} amendments; the limit is ${AMEND_MAX_COUNT}${hidden ? ` (${hidden} wholly superseded do not count)` : ''}`);
  if (out.amendments.length > AMEND_MAX_PINNED) problems.push(`the issue has ${out.amendments.length} pinned amendments, superseded ones included; the limit is ${AMEND_MAX_PINNED}`);
  for (const a of out.amendments) {
    if (a.body.length > AMEND_MAX_CHARS) problems.push(`amendment ${a.id} is ${a.body.length} characters; the limit is ${AMEND_MAX_CHARS}`);
  }
  out.overLimit = problems.length ? problems.join('; ') : null;
  return out;
}

/**
 * A one-line, defanged excerpt for a comment that quotes someone's text. Removes `<!--` and `-->` (repeatedly,
 * so none can be rebuilt from what is left), neutralises `@` so nothing pings, and collapses whitespace.
 */
export function defang(text, n = 80) {
  let s = String(text ?? '');
  while (/<!--|-->/.test(s)) s = s.replace(/<!--|-->/g, '');
  s = s.replace(/@/g, '@​').replace(/\s+/g, ' ').trim();
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

/** The comment ids listed under the brief's `## Amendments` section (any six-plus digit number under that heading). */
export function amendmentsListedIn(briefBody) {
  const text = String(briefBody ?? '');
  const m = AMENDMENTS_HEADING.exec(text);
  if (!m) return new Set();
  const rest = text.slice(m.index + m[0].length);
  const next = rest.search(/^#{1,2}\s/m);
  const section = next === -1 ? rest : rest.slice(0, next);
  return new Set([...section.matchAll(/\b\d{6,}\b/g)].map((x) => Number(x[0])));
}

/**
 * The newest brief and plan on an issue: comments by the factory or a project member that carry the
 * `## Design brief` / `## Module plan` heading. Outside voices can never supply the contract.
 */
export function findSpec(context, { bot = factoryBotLogin() } = {}) {
  const comments = (context?.comments ?? []).filter((c) => projectVoice(c, bot));
  const newest = (re) => {
    const c = comments.findLast((m) => re.test(m.body ?? ''));
    return c ? { id: c.id, sha256: sha256(c.body), body: c.body, author: c.author } : null;
  };
  return { brief: newest(BRIEF_HEADING), plan: newest(PLAN_HEADING) };
}

/** The hidden marker the factory posts at approval. `amendments` are {id, sha256}. */
export function pinMarker({ brief, plan, amendments = [] }) {
  if (!brief?.id) throw new Error('cannot pin a contract without a brief');
  const amend = amendments.length ? amendments.map((a) => `${Number(a.id)}:${a.sha256}`).join(',') : 'none';
  return `<!-- cimmeria-factory:contract brief=${brief.id}:${brief.sha256} plan=${plan?.id ? `${plan.id}:${plan.sha256}` : 'none'} amend=${amend} -->`;
}

/** Parses a pin. A marker without the amend field (approved before amendments existed) has no amendments. */
export function parsePin(text) {
  const m = PIN_RE.exec(String(text ?? ''));
  if (!m) return null;
  const amendments = m[5] && m[5] !== 'none'
    ? m[5].split(',').map((p) => { const [id, hash] = p.split(':'); return { id: Number(id), sha256: hash }; })
    : [];
  return { brief: { id: Number(m[1]), sha256: m[2] }, plan: m[3] ? { id: Number(m[3]), sha256: m[4] } : null, amendments };
}

/**
 * The latest pin on the issue, with the comment that carries it. Only the factory's own comments count:
 * anyone can type a marker.
 */
export function latestPinRecord(context, { bot = factoryBotLogin() } = {}) {
  for (const c of [...(context?.comments ?? [])].reverse()) {
    if (c.author !== bot) continue;
    const pin = parsePin(c.body);
    if (pin) return { pin, id: c.id, at: c.createdAt ?? null };
  }
  return null;
}

export function latestPin(context, opts = {}) {
  return latestPinRecord(context, opts)?.pin ?? null;
}

/**
 * The comment that pins a contract at approval: says what was approved, lists the amendments, and carries
 * the marker. Quoted text is defanged to one line, so it cannot forge a second marker or ping anyone.
 * @param opts.amendments accepted amendments (findAmendments), withdrawn/ignored as findAmendments returns them
 * @param opts.unlisted accepted amendment ids missing from the brief's `## Amendments` section
 * @param opts.superseded `{by, target, item}` edges that replace an earlier amendment or item (effectiveAmendments)
 * @param opts.noop `{by, target, item, reason}` edges listed with no effect
 */
export function pinComment(spec, approver, { amendments = [], withdrawn = [], ignored = [], unlisted = [], superseded = [], noop = [] } = {}) {
  const ref = (p, what) => (p ? `- ${what}: comment ${p.id} (sha256 \`${p.sha256.slice(0, 12)}\`)` : `- ${what}: none`);
  const who = (c) => defang(c.author, 40);
  const section = (title, rows) => (rows.length ? [`**${title}:**`, ...rows].join('\n') : '');
  // The excerpt is the amendment as a run sees it: a superseded item or amendment is a placeholder, never its text.
  const excerpt = (a) => {
    const whole = superseded.find((s) => Number(s.target) === Number(a.id) && !s.item);
    if (whole) return `[Amendment ${Number(a.id)} superseded by amendment ${Number(whole.by)}]`;
    const items = Object.fromEntries(superseded.filter((s) => Number(s.target) === Number(a.id) && s.item).map((s) => [Number(s.item), Number(s.by)]));
    if (!a.body || Object.keys(items).length === 0) return a.text ?? amendmentText(a.body ?? '');
    return amendmentText(renderAmendmentBody(a.body, items));
  };
  return [
    `**Contract pinned** at approval${approver ? ` by @${approver}` : ''}. Every factory run on this issue and its pull requests works from exactly these comments:`,
    ref(spec.brief, 'Design brief'),
    ref(spec.plan, 'Module plan'),
    section('Amendments pinned', amendments.map((a) => `- comment ${Number(a.id)} by ${who(a)} (sha256 \`${a.sha256.slice(0, 12)}\`): ${defang(excerpt(a))}`)),
    section('Superseded (replaced by a later amendment, kept pinned for the record)', superseded.map((s) => `- comment ${Number(s.target)}${s.item ? ` item ${Number(s.item)}` : ''} superseded by comment ${Number(s.by)}`)),
    section('No effect (listed, changes nothing)', noop.map((n) => `- comment ${Number(n.by)}: ${defang(n.reason, 120)}`)),
    section('Withdrawn (not part of the contract)', withdrawn.map((w) => `- comment ${Number(w.id)} by ${who(w)}`)),
    section('Ignored (not part of the contract)', ignored.map((i) => `- comment ${Number(i.id)} by ${who(i)}: ${defang(i.reason, 60)}`)),
    unlisted.length ? `**Not listed in the brief: ${unlisted.map(Number).join(', ')}.** The brief's \`## Amendments\` section should name each one and how it is met. Approval is not refused for this.` : '',
    'If either is edited, the factory stops instead of using it. To change the contract, edit it, then remove and re-add `spec:approved`.',
    pinMarker({ brief: spec.brief, plan: spec.plan, amendments }),
  ].filter(Boolean).join('\n\n');
}

/**
 * The contract a run works from.
 * - With a pin: the pinned comments and amendments, verified by hash. Missing or edited ones stop the run.
 * - Without one (a human's PR, or an issue approved before pinning existed): the newest brief and plan,
 *   unverified, so the agent still sees them whole. No amendments: nothing has authorised them.
 * `amendments` is the effective set: pinned amendments not superseded as a whole, with `supersededItems`.
 * `pinnedAmendments` is every pinned amendment, superseded ones included, which is what the pin records.
 * `superseded` lists the supersession edges that apply. `lateAmendments` counts `/amend` comments by someone other
 * than the factory, posted after the pin and not in it; `lateSupersedes` counts the ones among them with a
 * `supersedes:` line. Both are only computed with a pin; the run says so, and changes nothing.
 * @param {{ requireBrief?: boolean, requirePlan?: boolean }} needs what this run cannot do without
 * @returns {{ ok: true, brief, plan, pinned: boolean, amendments: object[], pinnedAmendments: object[], superseded: object[], lateAmendments: number, lateSupersedes: number } | { ok: false, reason: string }}
 */
export function resolveContract(context, { pin, bot = factoryBotLogin(), requireBrief = false, requirePlan = false } = {}) {
  const record = latestPinRecord(context, { bot });
  pin ??= record?.pin ?? null;
  const byId = new Map((context?.comments ?? []).map((c) => [Number(c.id), c]));
  let brief = null;
  let plan = null;
  const pinnedList = [];
  if (pin) {
    const take = (p, what) => {
      if (!p) return { part: null };
      const c = byId.get(Number(p.id));
      if (!c) return { error: `the ${what} pinned at approval (comment ${p.id}) is no longer on issue #${context?.number}` };
      if (sha256(c.body) !== p.sha256) return { error: `the ${what} (comment ${p.id}) was edited after approval; re-approve it (remove and re-add spec:approved) so the factory works from what a human approved` };
      return { part: { id: c.id, sha256: p.sha256, body: c.body, author: c.author } };
    };
    const b = take(pin.brief, 'design brief');
    if (b.error) return { ok: false, reason: b.error };
    const p = take(pin.plan, 'module plan');
    if (p.error) return { ok: false, reason: p.error };
    brief = b.part;
    plan = p.part;
    for (const a of pin.amendments ?? []) {
      const c = byId.get(Number(a.id));
      if (!c) return { ok: false, reason: `amendment ${a.id} is no longer on issue #${context?.number}` };
      if (sha256(c.body) !== a.sha256) return { ok: false, reason: `amendment ${a.id} was edited after approval; re-approve (remove and re-add spec:approved). If you meant to withdraw this amendment, remove and re-add \`spec:approved\`.` };
      pinnedList.push({ id: c.id, sha256: a.sha256, body: c.body, author: c.author });
    }
  } else {
    ({ brief, plan } = findSpec(context, { bot }));
  }
  if (requireBrief && !brief) return { ok: false, reason: `issue #${context?.number} has no design brief` };
  if (requirePlan && !plan) return { ok: false, reason: `issue #${context?.number} is a systems issue with no module plan` };
  // The effective set is recomputed from the pinned bodies, which were verified above. Approval already refused
  // any invalid edge, so this only applies the same supersession the pin recorded.
  const effective = pin ? effectiveAmendments(pinnedList) : { active: [], superseded: [] };
  let lateAmendments = 0;
  let lateSupersedes = 0;
  if (pin) {
    const pinnedIds = new Set((pin.amendments ?? []).map((a) => Number(a.id)));
    const late = (context?.comments ?? []).filter((c) => isAmendment(c.body) && !isBotComment(c, bot) && !pinnedIds.has(Number(c.id))
      && (!record?.at || !c.createdAt || c.createdAt > record.at));
    lateAmendments = late.length;
    lateSupersedes = late.filter((c) => supersedesOf(c.body).length > 0).length;
  }
  return {
    ok: true, brief, plan, pinned: Boolean(pin),
    amendments: effective.active, pinnedAmendments: pinnedList, superseded: effective.superseded,
    lateAmendments, lateSupersedes,
  };
}
