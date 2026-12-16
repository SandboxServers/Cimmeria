// Test-only loopback GitHub (FR-41): answers the CLI's HTTP calls from a fixture's fake transport, so a parity test
// can run `route` and `apply` as child processes and read back the writes they made. Binds 127.0.0.1 on port 0 only.
import { createServer } from 'node:http';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';

/** Reads a request body as text. */
async function readBody(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  return body;
}

/**
 * startFakeServer(state): serves `state` over HTTP. Each request becomes one call on the fake transport: a REST
 * request is `fake.req(method, path, body)` with `/repos/<owner>/<repo>/` rewritten to `/repos/{repo}/` (the form
 * the fake logs); `POST /graphql` is `fake.gql`. A thrown `-> <status>` becomes that status; any other throw is 500.
 * The caller closes the server (`close()`), normally in `finally`.
 */
export async function startFakeServer(state) {
  const fake = createFakeGitHub(state);
  const server = createServer(async (req, res) => {
    const send = (code, payload) => {
      res.writeHead(code, { 'content-type': 'application/json' });
      res.end(payload === undefined ? '' : JSON.stringify(payload));
    };
    try {
      const raw = await readBody(req);
      const body = raw ? JSON.parse(raw) : undefined;
      const path = req.url.replace(/^\/repos\/[^/]+\/[^/]+\//, '/repos/{repo}/');
      if (req.method === 'POST' && path === '/graphql') return send(200, { data: await fake.gql(body?.query, body?.variables) });
      return send(200, await fake.req(req.method, path, body));
    } catch (err) {
      const status = /-> (\d{3})/.exec(String(err?.message ?? ''))?.[1];
      return send(status ? Number(status) : 500, { message: String(err?.message ?? err).split('\n')[0] });
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}`;
  return { url, fake, close: () => new Promise((resolve) => server.close(resolve)) };
}
