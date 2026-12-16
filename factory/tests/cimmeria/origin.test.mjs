// Trusted API origin (C11, FR-32): where a GitHub token may go, and what `req` may reach. Every fetch is a
// recorder that is restored in `finally`; nothing reaches the network.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apiOrigin, resolveUrl } from '../../cimmeria/origin.mjs';
import { client } from '../../lib/github.mjs';

const NONE = { trustedOrigins: [] };

// Replaces fetch with a recorder for the duration of fn; the responder returns the response for each call.
async function withFetch(responder, fn) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return responder(String(url), init);
  };
  try {
    await fn(calls);
  } finally {
    globalThis.fetch = original;
  }
}

// Sets process.env keys for the duration of fn (undefined removes a key); restores them in finally.
async function withEnv(vars, fn) {
  const saved = {};
  for (const key of Object.keys(vars)) {
    saved[key] = process.env[key];
    if (vars[key] === undefined) delete process.env[key];
    else process.env[key] = vars[key];
  }
  try {
    return await fn();
  } finally {
    for (const key of Object.keys(saved)) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}

const json = (body, status = 200) => ({ status, ok: status < 300, text: async () => body });

test('apiOrigin: unset means the public API origin', () => {
  assert.equal(apiOrigin({}, NONE), 'https://api.github.com');
  assert.equal(apiOrigin({ GITHUB_API_URL: 'https://api.github.com' }, NONE), 'https://api.github.com');
  assert.equal(apiOrigin({ GITHUB_API_URL: 'https://api.github.com/' }, NONE), 'https://api.github.com');
});

test('apiOrigin rejects every origin that is not exact', () => {
  const bad = [
    'http://api.github.com',
    'https://api.github.com:8443',
    'https://api.github.com:443',
    'https://u:p@api.github.com',
    'https://api.github.com/x',
    'https://api.github.com?x=1',
    'https://api.github.com#x',
    'https://untrusted.example',
  ];
  for (const raw of bad) {
    assert.throws(() => apiOrigin({ GITHUB_API_URL: raw }, NONE), /untrusted origin/, raw);
  }
});

test('apiOrigin accepts only the entries of policy trustedOrigins beyond the public origin', () => {
  const policy = { trustedOrigins: ['https://ghes.fixture.example'] };
  assert.equal(apiOrigin({ GITHUB_API_URL: 'https://ghes.fixture.example' }, policy), 'https://ghes.fixture.example');
  assert.throws(() => apiOrigin({ GITHUB_API_URL: 'https://ghes.fixture.example' }, NONE), /untrusted origin/);
});

test('the test-only loopback origin holds only when all three conditions hold', () => {
  const url = 'http://127.0.0.1:9';
  assert.equal(apiOrigin({ GITHUB_API_URL: url, FACTORY_TEST_ORIGIN: url }, NONE), url);
  assert.throws(() => apiOrigin({ GITHUB_API_URL: url }, NONE), /untrusted origin/, 'FACTORY_TEST_ORIGIN unset');
  assert.throws(() => apiOrigin({ GITHUB_API_URL: url, FACTORY_TEST_ORIGIN: 'http://127.0.0.1:10' }, NONE), /untrusted origin/, 'not equal');
  assert.throws(() => apiOrigin({ GITHUB_API_URL: 'http://localhost:9', FACTORY_TEST_ORIGIN: 'http://localhost:9' }, NONE), /untrusted origin/, 'not 127.0.0.1');
});

test('resolveUrl resolves {repo} paths and refuses other origins without echoing the path', () => {
  assert.equal(resolveUrl('https://api.github.com', 'o/r', '/repos/{repo}/issues/1'), 'https://api.github.com/repos/o/r/issues/1');
  assert.equal(resolveUrl('https://api.github.com', 'o/r', 'https://api.github.com/repos/o/r?page=2'), 'https://api.github.com/repos/o/r?page=2');
  assert.throws(
    () => resolveUrl('https://api.github.com', 'o/r', 'https://untrusted.example/x?token=1'),
    (e) => e.message === 'untrusted origin: https://untrusted.example',
  );
  assert.throws(
    () => resolveUrl('https://api.github.com', 'o/r', 'https://u:p@api.github.com/x'),
    (e) => e.message === 'untrusted origin: userinfo',
  );
});

test('client() refuses an untrusted GITHUB_API_URL before it reads the token', async () => {
  await withEnv({ GITHUB_API_URL: 'https://untrusted.example' }, async () => {
    const opts = {
      repo: 'o/r',
      get token() {
        throw new Error('token read');
      },
    };
    assert.throws(() => client(opts), /untrusted origin/);
  });
});

test('client({ api }) refuses an untrusted explicit api before it reads the token', async () => {
  await withEnv({ GITHUB_API_URL: undefined, FACTORY_TEST_ORIGIN: undefined }, () =>
    withFetch(() => json('{}'), async (calls) => {
      const opts = {
        api: 'https://untrusted.example',
        repo: 'o/r',
        get token() {
          throw new Error('token read');
        },
      };
      assert.throws(() => client(opts), /untrusted origin/);
      assert.equal(calls.length, 0);
      assert.throws(() => client({ api: 'https://api.github.com:8443', token: 't', repo: 'o/r' }), /untrusted origin/);
      assert.throws(() => client({ api: 'http://127.0.0.1:9', token: 't', repo: 'o/r' }), /untrusted origin/, 'FACTORY_TEST_ORIGIN unset');
      assert.equal(calls.length, 0);
    }),
  );
});

test('req refuses an absolute URL with userinfo on the trusted origin, with 0 fetches and no echo', async () => {
  await withEnv({ GITHUB_API_URL: undefined, FACTORY_TEST_ORIGIN: undefined }, () =>
    withFetch(() => json('{}'), async (calls) => {
      const gh = client({ token: 't', repo: 'o/r' });
      await assert.rejects(gh.req('GET', 'https://u:p@api.github.com/x'), (e) => e.message === 'untrusted origin: userinfo');
      assert.equal(calls.length, 0);
    }),
  );
});

test('req to another origin fetches 0 times; to the same origin it fetches once with redirect manual', async () => {
  await withEnv({ GITHUB_API_URL: undefined, FACTORY_TEST_ORIGIN: undefined }, () =>
    withFetch(() => json('{"number":1}'), async (calls) => {
      const gh = client({ token: 't', repo: 'o/r' });
      await assert.rejects(gh.req('GET', 'https://untrusted.example/x'), /untrusted origin/);
      assert.equal(calls.length, 0);
      assert.deepEqual(await gh.req('GET', '/repos/{repo}/issues/1'), { number: 1 });
      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, 'https://api.github.com/repos/o/r/issues/1');
      assert.equal(calls[0].init.redirect, 'manual');
    }),
  );
});

test('a 3xx response rejects with redirect refused', async () => {
  await withEnv({ GITHUB_API_URL: undefined, FACTORY_TEST_ORIGIN: undefined }, () =>
    withFetch(() => json('', 302), async () => {
      const gh = client({ token: 't', repo: 'o/r' });
      await assert.rejects(gh.req('GET', '/repos/{repo}/issues/1'), /redirect refused/);
    }),
  );
});

test('paged page 2 and gql use the same origin; upload is disabled with 0 fetches', async () => {
  const full = JSON.stringify(Array.from({ length: 100 }, (_, i) => ({ id: i })));
  await withEnv({ GITHUB_API_URL: undefined, FACTORY_TEST_ORIGIN: undefined }, () =>
    withFetch((url) => json(url.endsWith('&page=1') ? full : url.includes('/graphql') ? '{"data":{"x":1}}' : '[]'), async (calls) => {
      const gh = client({ token: 't', repo: 'o/r' });
      assert.equal((await gh.paged('/repos/{repo}/issues')).length, 100);
      assert.deepEqual(await gh.gql('query{x}'), { x: 1 });
      assert.ok(calls.length >= 3);
      for (const call of calls) assert.ok(call.url.startsWith('https://api.github.com/'), call.url);
      const before = calls.length;
      await assert.rejects(gh.upload('https://uploads.github.com/x{?name,label}', 'a', new Uint8Array(1), 'application/octet-stream'), /upload is disabled/);
      assert.equal(calls.length, before);
    }),
  );
});

test('lib/github.mjs carries no gh token fallback', () => {
  const src = readFileSync(new URL('../../lib/github.mjs', import.meta.url), 'utf8');
  assert.equal(src.includes("'auth', 'token'"), false);
});
