// FR-42: the stub loader for a CLI child process, preloaded with
// `node --import ./factory/tests/cimmeria/stub/register.mjs factory/cli.mjs <cmd>`. child_process goes to
// child-process.mjs through hooks.mjs; fetch is replaced by a recorder that logs the URL and throws.
import { register } from 'node:module';
import { logStub } from './child-process.mjs';

register('./hooks.mjs', import.meta.url);

// FACTORY_STUB_FETCH=0 (FR-41.2): leave fetch alone, so a run can read the loopback fake GitHub while spawns stay stubbed.
if (process.env.FACTORY_STUB_FETCH !== '0') {
  globalThis.fetch = async (url) => {
    logStub({ kind: 'fetch', url: String(url) });
    throw new Error(`network stubbed in the factory matrix: ${url}`);
  };
}
