// D-FW38, D-FW39: a paid model run starts only on run attempt 1. There is no per-issue or per-day count, no
// marker artifact and no token: the check reads two environment variables and nothing else.
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Pure. Returns the first refusal reason, or null. The issue must be a plain issue number; the attempt must be 1:
// a re-run never starts a paid model run.
export function paidRunRefusal({ attempt, issue }) {
  const text = issue === undefined || issue === null ? '' : String(issue);
  if (!/^[1-9][0-9]{0,9}$/.test(text)) return 'issue number missing or malformed';
  if (String(attempt) !== '1') return `run attempt ${attempt} is not 1; a re-run never starts a paid model run`;
  return null;
}

// Script entry: the workflow runs this before the model. Prints the reason or the pass line.
if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  const issue = process.env.ISSUE_NUMBER;
  const refusal = paidRunRefusal({ attempt: process.env.GITHUB_RUN_ATTEMPT, issue });
  if (refusal) {
    console.error(`factory: refused: paid run: ${refusal}`);
    process.exit(1);
  }
  console.log(`paid run ok: issue ${issue}, attempt 1`);
  process.exit(0);
}
