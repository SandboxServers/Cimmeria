// GitHub write guard (C5, D-FR8): the second choke point. Every non-GET call the donor makes goes
// through here, so a code path the policy never heard of cannot write. Anything unclassified is refused.

import { PolicyRejection } from './policy.mjs';
import { ownClaimWrite } from './claim.mjs';
import { sendWrite } from './rate-limit.mjs';

// Accepts the donor's '{repo}' placeholder or a literal owner/name.
const REPO = '^/repos/(?:\\{repo\\}|[^/]+/[^/]+)';
// subject: the first capture group is the issue or PR number the write is aimed at (checked in triage).
const route = (method, tail, op, subject = false) => ({ method, pattern: new RegExp(`${REPO}${tail}$`), op, subject });

/** WRITE_ROUTES: every REST write `execute` in lib/github.mjs can make, plus the other writers (nits, findings). */
export const WRITE_ROUTES = [
  route('POST', '/issues/(\\d+)/comments', 'comment', true),
  route('PATCH', '/issues/comments/(\\d+)', 'updateComment'),
  route('DELETE', '/issues/comments/(\\d+)', 'deleteComment'),
  route('POST', '/issues/(\\d+)/labels', 'addLabels', true),
  route('DELETE', '/issues/(\\d+)/labels/([^/]+)', 'removeLabel', true),
  route('PATCH', '/issues/(\\d+)', 'editIssue', true),
  route('POST', '/issues', 'createIssue'),
  route('POST', '/pulls', 'createPr'),
  route('PATCH', '/pulls/(\\d+)', 'editPr', true),
  route('POST', '/pulls/(\\d+)/reviews', 'review', true),
  route('PUT', '/pulls/(\\d+)/reviews/(\\d+)/dismissals', 'dismissReview', true),
  route('POST', '/pulls/(\\d+)/requested_reviewers', 'requestReviewers', true),
  route('POST', '/statuses/([0-9a-fA-F]+)', 'status'),
  route('POST', '/dispatches', 'dispatch'),
  route('POST', '/releases', 'release'),
  route('POST', '/labels', 'createLabel'),
  // Not in the C5 table, but execute's replyThread writes it; without a row it would be refused as unknown.
  route('POST', '/pulls/(\\d+)/comments/(\\d+)/replies', 'replyThread', true),
];

const strip = (path) => String(path).split('?')[0].replace(/\/+$/, '');
const find = (method, path) => WRITE_ROUTES.find((r) => r.method === String(method).toUpperCase() && r.pattern.test(strip(path)));

/** classifyWrite: the op for a write, or null when no route matches. */
export function classifyWrite(method, path) {
  return find(method, path)?.op ?? null;
}

const isRead = (method) => ['GET', 'HEAD'].includes(String(method).toUpperCase());
// A query starts with `query` or `{` after any commas, BOMs and comments (GraphQL treats commas as whitespace).
const QUERY_START = /^[\s,﻿]*(?:#[^\n]*\n[\s,﻿]*)*(?:query\b|\{)/;
// Fails closed: anything that is not a plainly started query, or that names a mutation or subscription, is a write.
const isMutation = (q) => {
  const s = String(q ?? '');
  return /\b(?:mutation|subscription)\b/.test(s) || !QUERY_START.test(s);
};
const deny = (code, reason, extra) => new PolicyRejection({ code, reason, ...extra });
// A write may only target the bound repository: '{repo}' or the same owner/name, compared case-insensitively.
const sameRepo = (gh, path) => {
  const m = /^\/repos\/(\{repo\}|[^/]+\/[^/]+)(?:\/|$)/.exec(strip(path));
  return !!m && (m[1] === '{repo}' || m[1].toLowerCase() === String(gh.repo ?? '').toLowerCase());
};

/**
 * guard: wrap a client so that reads pass and writes are recorded (shadow), forwarded under the triage
 * allow-list (triage), or refused (off, unknown, anything else).
 */
export function guard(gh, policy, { subject = null, onWrite = () => {}, live = null } = {}) {
  const mode = policy.mode;

  // Returns { forward: true } or { forward: false, result }, or throws.
  function decide(method, path, body, op) {
    if (mode === 'off') throw deny('MODE_OFF', `${method} ${path}: the factory is off`);
    // An unexpected mode must not fall through to the triage allow-list.
    if (!['shadow', 'triage', 'pilot'].includes(mode)) throw deny('MODE_OFF', `${method} ${path}: unknown factory mode ${mode}`);
    if (!op) throw deny('OP_NOT_ALLOWED', `${method} ${path} is not a classified write`);
    if (op !== 'graphqlMutation' && !sameRepo(gh, path)) throw deny('OP_NOT_ALLOWED', `${method} ${path} targets another repository`);
    const record = (sent) => onWrite({ method, path, body, op, sent });
    if (mode === 'shadow') {
      record(false);
      return { forward: false, result: { id: 0, number: 0, shadow: true } };
    }
    // triage and pilot: a paused factory writes nothing (FR-31, C5a), then the allow-list, the subject, the labels.
    if (policy.paused) throw deny('PAUSED', `${method} ${path} refused: the factory is paused`);
    const ops = mode === 'pilot' ? (policy.pilot?.ops ?? []) : (policy.triage?.ops ?? []);
    const hit = find(method, path);
    // C20 (FR-33.3): in triage the only comment edit is the subject's own execution claim, by comment id.
    const n = hit ? Number(hit.pattern.exec(strip(path))?.[1]) : NaN;
    const claimPatch = mode === 'triage' && ownClaimWrite(subject, op, path);
    if (!ops.includes(op) && !claimPatch) throw deny('OP_NOT_ALLOWED', `op ${op} is not allowed in ${mode} mode`);
    // A claim PATCH is checked by comment id above, so the subject number checks below skip it.
    if (!claimPatch && hit?.subject) {
      if (!subject || n !== subject.number) throw deny('OP_NOT_ALLOWED', `${op} targets #${n}, not the subject`);
    } else if (!claimPatch && !hit?.subject && ['comment', 'addLabels', 'removeLabel'].includes(op)) {
      throw deny('OP_NOT_ALLOWED', `${op} has no subject number`);
    }
    // addLabels takes a raw array or { labels: [...] } only; any other shape would carry an unchecked label.
    if (op === 'addLabels' && !Array.isArray(body) && (!Array.isArray(body?.labels) || Object.keys(body).some((k) => k !== 'labels'))) {
      throw deny('LABEL_NOT_ALLOWED', 'addLabels body must be an array or { labels: [...] }');
    }
    // GitHub also takes a raw array body for addLabels, so the array form is checked too.
    if (body?.labels !== undefined && !Array.isArray(body.labels)) throw deny('LABEL_NOT_ALLOWED', 'labels must be an array');
    const labels = Array.isArray(body) ? [...body] : [...(body?.labels ?? [])];
    // C14: a removal is checked against vocabulary.owned (C5a), an addition against triage.labels (the addable names).
    if (op === 'removeLabel') {
      let name;
      try {
        name = decodeURIComponent(hit.pattern.exec(strip(path))[2]);
      } catch {
        throw deny('LABEL_NOT_ALLOWED', 'label name is not a valid URI component');
      }
      if (!(policy.vocabulary?.owned ?? []).includes(name)) throw deny('LABEL_NOT_ALLOWED', `label ${name} is not owned by the factory`);
      return { forward: true };
    }
    const patterns = (policy.triage?.labels ?? []).map((p) => new RegExp(p));
    for (const l of labels) {
      const name = typeof l === 'string' ? l : l?.name;
      if (!patterns.some((re) => re.test(String(name)))) throw deny('LABEL_NOT_ALLOWED', `label ${name} is not allowed`);
    }
    return { forward: true };
  }

  // Forwards a write only after decide() passes and the live hook (FR-31) finds no rejection. The hook
  // reads current state, so a pause, a removed opt-in or a new generation stops the write that follows. After a rate limit
  // the hook runs again before the write is sent again (D-R4-37). A GraphQL mutation is never sent again.
  async function send(method, path, body, op, call) {
    const d = decide(method, path, body, op);
    if (!d.forward) return d.result;
    let logged = false;
    const check = async ({ again }) => {
      const rejection = live ? await live({ op, method, path, body, again }) : null;
      if (rejection) throw deny(rejection.code, rejection.reason);
    };
    // Logged once, when the transport is actually called: a check that refuses a later run logs nothing.
    const transmit = () => {
      if (!logged) onWrite({ method, path, body, op, sent: true });
      logged = true;
      return call();
    };
    // A body rewrite was built from an earlier read: sent again after a wait, it could drop an edit made meanwhile (D-R4-37).
    const rewrite = (op === 'editPr' || op === 'editIssue') && body?.body !== undefined;
    return sendWrite({ check, send: transmit, resend: op !== 'graphqlMutation' && !rewrite });
  }

  async function req(method, path, body) {
    if (isRead(method)) return gh.req(method, path, body);
    // A GraphQL POST through req is a query unless it is a mutation.
    if (strip(path) === '/graphql') {
      if (!isMutation(body?.query)) return gh.req(method, path, body);
      return send(method, path, body, 'graphqlMutation', () => gh.req(method, path, body));
    }
    return send(String(method).toUpperCase(), path, body, classifyWrite(method, path), () => gh.req(method, path, body));
  }

  async function gql(query, variables) {
    if (!isMutation(query)) return gh.gql(query, variables);
    return send('POST', '/graphql', { query, variables }, 'graphqlMutation', () => gh.gql(query, variables));
  }

  // Release assets are never uploaded, in any mode.
  async function upload() {
    throw deny('OP_NOT_ALLOWED', 'upload is never allowed');
  }

  return { repo: gh.repo, req, paged: (...a) => gh.paged(...a), upload, gql };
}
