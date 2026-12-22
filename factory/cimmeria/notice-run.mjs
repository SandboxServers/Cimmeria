// Factory issue templates (campaign factory-issue-templates, IT-10a, design § 2.6): the needs-info notice runner.
// The notice workflow runs this once per issue. It reads the issue and its comments and writes the one needs-info
// comment that planNotice names. It never labels, closes or edits anything else, and it never quotes body text in a
// log line or a comment. The `gh` it receives is wrapped in an allowlist, so only the routes below reach GitHub.
import { pathToFileURL } from 'node:url';
import { client } from '../lib/github.mjs';
import { inputHash } from './approval.mjs';
import { FORM_REFUSALS, formGate, identifyForm, loadMap } from './form-check.mjs';
import { loadPolicy } from './policy.mjs';
import { pauseVerdict } from './pause.mjs';
import { planNotice } from './notice.mjs';
import { parseSections } from './sections.mjs';

const ISSUE_PATH = /^\/repos\/\{repo\}\/issues\/[1-9][0-9]*$/;
const COMMENTS_PATH = /^\/repos\/\{repo\}\/issues\/[1-9][0-9]*\/comments$/;
const COMMENT_PATH = /^\/repos\/\{repo\}\/issues\/comments\/[1-9][0-9]*$/;

/**
 * Wraps `gh` in the allowlist: GET one issue (also the decision GET that formGate makes), the paged GET of an issue's
 * comments, the POST of a comment and the PATCH of a comment. Anything else throws `notice: route refused`.
 */
export function guardGh(gh) {
  return {
    repo: gh?.repo,
    async req(method, path, body) {
      const allowed = (method === 'GET' && ISSUE_PATH.test(path))
        || (method === 'POST' && COMMENTS_PATH.test(path))
        || (method === 'PATCH' && COMMENT_PATH.test(path));
      if (!allowed) throw new Error('notice: route refused');
      return gh.req(method, path, body);
    },
    async paged(path) {
      if (!COMMENTS_PATH.test(path)) throw new Error('notice: route refused');
      return gh.paged(path);
    },
  };
}

/**
 * The notice run for one issue. Each step may end the run; the action names the outcome. `exit` is the process exit
 * code: 1 only for a bad issue number, 0 otherwise.
 */
export async function runNotice({ env, gh, map = loadMap(), say = console.log }) {
  const out = (action, exit = 0) => {
    say(`notice: ${action}`);
    return { action, exit };
  };
  if (env.FACTORY_MODE !== 'triage') return out('skip-mode');
  const policy = loadPolicy(env);
  if (env.FACTORY_PAUSED_SNAPSHOT !== '0' || policy.paused) return out('skip-paused');
  const n = String(env.ISSUE_NUMBER ?? '');
  if (!/^[1-9][0-9]{0,9}$/.test(n)) return out('bad-issue', 1);

  const api = guardGh(gh);
  const issue = await api.req('GET', `/repos/{repo}/issues/${n}`);
  if (issue.pull_request || issue.state === 'closed') return out('skip-closed');

  const gate = await formGate({ issue, gh: api, map });
  if (gate.ok || !Object.values(FORM_REFUSALS).includes(gate.code)) return out('skip-valid');

  const comments = (await api.paged(`/repos/{repo}/issues/${n}/comments`)).map((c) => ({
    id: c.id,
    author: c.user?.login,
    body: c.body,
  }));
  const plan = planNotice({
    comments,
    botLogin: env.FACTORY_BOT_LOGIN,
    form: identifyForm(parseSections(issue.body), issue, map).form,
    inputHash: inputHash(issue.body, issue.title),
    missing: gate.missing,
    optInLabel: policy.optInLabel,
  });
  if (plan.action === 'create') {
    if (await pauseVerdict(gh)) return out('skip-paused');
    await api.req('POST', `/repos/{repo}/issues/${n}/comments`, { body: plan.body });
    return out('created');
  }
  if (plan.action === 'update') {
    if (await pauseVerdict(gh)) return out('skip-paused');
    await api.req('PATCH', `/repos/{repo}/issues/comments/${plan.id}`, { body: plan.body });
    return out('updated');
  }
  return out('none');
}

// CLI: the notice workflow runs this file with GH_TOKEN set (the App token from the workflow step).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const gh = client({ token: process.env.GH_TOKEN });
  const { exit } = await runNotice({ env: process.env, gh });
  process.exitCode = exit;
}
