// Test environment for the factory suite. Node preloads this file into every
// test process with `node --test --import ./factory/tests/setup.mjs`, so each
// test sees the same CI-like settings: a fixed bot login, no tokens, no factory
// mode, and no network. A test that needs fetch stubs it itself.

process.env.FACTORY_BOT_LOGIN = 'cimmeria-factory[bot]';
delete process.env.GH_TOKEN;
delete process.env.GITHUB_TOKEN;
delete process.env.FACTORY_MODE;
// The donor's localToken() skips `gh auth token` when CI is set.
process.env.CI = '1';

globalThis.fetch = async (url) => {
  throw new Error(`network disabled in factory tests: ${url}`);
};
