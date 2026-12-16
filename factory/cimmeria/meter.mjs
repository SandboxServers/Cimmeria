// Request meter (C18, FR-33.2): counts the calls one process makes to GitHub, by kind, so the budgets in the
// review can be measured. It wraps the raw transport below the guard; the guard still sees every write.

const READ_METHODS = new Set(['GET', 'HEAD']);
// A GraphQL document is a mutation only when its operation is one; a query, or a bare selection set, is a read.
const isMutation = (query) => /^\s*mutation\b/.test(String(query ?? ''));

/**
 * meter(raw): wraps a transport `{ repo, req, paged, upload, gql }`. GET and HEAD requests, paged lists and
 * non-mutation gql are reads; every other call is a write. Returns `{ client, counts }`, where `counts` is live.
 */
export function meter(raw) {
  const counts = { reads: 0, writes: 0 };
  const read = () => { counts.reads++; };
  const write = () => { counts.writes++; };
  const client = {
    ...raw,
    req: (method, path, body) => {
      if (READ_METHODS.has(String(method).toUpperCase())) read(); else write();
      return raw.req(method, path, body);
    },
    paged: (path, ...rest) => { read(); return raw.paged(path, ...rest); },
    upload: (...args) => { write(); return raw.upload(...args); },
    gql: (query, variables) => {
      if (isMutation(query)) write(); else read();
      return raw.gql(query, variables);
    },
  };
  return { client, counts };
}
