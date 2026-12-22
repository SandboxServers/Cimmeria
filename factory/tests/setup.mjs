// Test environment for the factory suite. Node preloads this file into every
// test process with `node --test --import ./factory/tests/setup.mjs`, so each
// test sees the same CI-like settings: a fixed bot login, no tokens, no factory
// mode, and no network. A test that needs fetch stubs it itself.
import { setModelExecutor } from '../cimmeria/executor.mjs';
import { setWaiter } from '../cimmeria/outage.mjs';

process.env.FACTORY_BOT_LOGIN = 'cimmeria-factory[bot]';
delete process.env.GH_TOKEN;
delete process.env.GITHUB_TOKEN;
delete process.env.FACTORY_MODE;
delete process.env.FACTORY_PAUSED;
delete process.env.GITHUB_API_URL;
delete process.env.FACTORY_TEST_ORIGIN;
// The donor's localToken() skips `gh auth token` when CI is set.
process.env.CI = '1';
// FR-67 (C39): the in-process suite spawns the model exactly as before. Child processes do not load this file, so they run the real executor.
process.env.FACTORY_TEST_EXECUTOR = '1';
setModelExecutor((key, args, opts, launch) => launch(args, opts));
// GitHub read retries (outage.mjs) must not really sleep in the in-process suite.
setWaiter(async () => {});

globalThis.fetch = async (url) => {
  throw new Error(`network disabled in factory tests: ${url}`);
};

// Pin git line endings for every git child process. Git for Windows sets core.autocrlf=true
// system-wide, which would check temp-repo files out as CRLF (FR-14 ruling).
const gitCount = Number(process.env.GIT_CONFIG_COUNT) || 0;
const gitKeys = Array.from({ length: gitCount }, (_, i) => process.env[`GIT_CONFIG_KEY_${i}`]);
if (!gitKeys.includes('core.autocrlf')) {
  process.env[`GIT_CONFIG_KEY_${gitCount}`] = 'core.autocrlf';
  process.env[`GIT_CONFIG_VALUE_${gitCount}`] = 'false';
  process.env.GIT_CONFIG_COUNT = String(gitCount + 1);
}
