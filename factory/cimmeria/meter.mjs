// Request meter (C18, FR-33.2; C23, FR-45): counts the calls one process makes to GitHub, by kind, so the budgets in
// the review can be measured. It wraps the raw transport below the guard; the guard still sees every write.

const READ_METHODS = new Set(['GET', 'HEAD']);
// A GraphQL document is a mutation only when its operation is one; a query, or a bare selection set, is a read.
const isMutation = (query) => /^\s*mutation\b/.test(String(query ?? ''));

/**
 * meter(raw, { pageSize, maxPages }): wraps a transport `{ repo, req, paged, upload, gql }`. GET and HEAD requests and
 * non-mutation gql are reads; every other call is a write. `paged` walks the pages itself over the metered `req`, so
 * each page is counted, and a list still full at `maxPages` throws rather than returning partial history (FR-45).
 * `core` counts every REST request and `graphql` every gql call. Returns `{ client, counts }`, where `counts` is live.
 */
export function meter(raw, { pageSize = 100, maxPages = 50 } = {}) {
  const counts = { reads: 0, writes: 0, core: 0, graphql: 0 };
  const read = () => { counts.reads++; };
  const write = () => { counts.writes++; };
  const client = {
    ...raw,
    req: (method, path, body) => {
      counts.core++;
      if (READ_METHODS.has(String(method).toUpperCase())) read(); else write();
      return raw.req(method, path, body);
    },
    paged: async (path) => {
      const sep = path.includes('?') ? '&' : '?';
      const out = [];
      for (let page = 1; page <= maxPages; page++) {
        const batch = await client.req('GET', `${path}${sep}per_page=${pageSize}&page=${page}`);
        out.push(...batch);
        if (batch.length < pageSize) return out;
      }
      throw new Error(`incomplete history: ${path} exceeds ${maxPages} pages`);
    },
    upload: (...args) => { counts.core++; write(); return raw.upload(...args); },
    gql: (query, variables) => {
      counts.graphql++;
      if (isMutation(query)) write(); else read();
      return raw.gql(query, variables);
    },
  };
  return { client, counts };
}
