// Trusted API origin (C11, FR-32, D-FR22): the only origins a GitHub token may be sent to. The default is the
// public API origin; policy `trustedOrigins` adds exact origins; a test-only loopback origin is allowed only
// when three conditions hold. Nothing here reads a token.
import POLICY_JSON from './policy.json' with { type: 'json' };

const PUBLIC_ORIGIN = 'https://api.github.com';
const LOOPBACK = /^http:\/\/127\.0\.0\.1:\d{1,5}$/;

// The origin of `raw` when `raw` is exactly an origin (one trailing slash allowed), else null. Userinfo, a
// non-default port spelling, a path, a query and a fragment all make it inexact.
function exactOrigin(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  return raw.replace(/\/$/, '') === url.origin ? url.origin : null;
}

// What a refusal may name: the origin only, never the userinfo, path or query.
function label(raw) {
  try {
    return new URL(raw).origin;
  } catch {
    return 'unparseable value';
  }
}

/** apiOrigin: the origin a GitHub token may be sent to, from GITHUB_API_URL. Throws `untrusted origin` otherwise. */
export function apiOrigin(env = process.env, policy = POLICY_JSON) {
  const raw = env.GITHUB_API_URL || PUBLIC_ORIGIN;
  const origin = exactOrigin(raw);
  const trusted = [PUBLIC_ORIGIN, ...(policy.trustedOrigins ?? [])];
  if (origin && origin.startsWith('https://') && trusted.includes(origin)) return origin;
  // The loopback test origin: set, equal to GITHUB_API_URL, and a 127.0.0.1 http origin with a port.
  if (origin && env.FACTORY_TEST_ORIGIN && env.FACTORY_TEST_ORIGIN === env.GITHUB_API_URL && LOOPBACK.test(raw)) return origin;
  throw new Error(`untrusted origin: ${label(raw)}`);
}

/**
 * resolveUrl: the absolute URL for a request. A path starting `/` resolves on `origin` with `{repo}` filled in;
 * an absolute URL is allowed only when its origin is exactly `origin`. Anything else throws.
 */
export function resolveUrl(origin, repo, path) {
  const text = String(path);
  if (text.startsWith('/')) return `${origin}${text.replaceAll('{repo}', repo)}`;
  let url = null;
  try {
    url = new URL(text);
  } catch {
    // Not absolute: refused below.
  }
  if (url && url.origin === origin && !url.username && !url.password) return text;
  // Userinfo is refused by name: the origin alone would hide it, and the URL itself is never echoed.
  if (url && (url.username || url.password)) throw new Error('untrusted origin: userinfo');
  throw new Error(`untrusted origin: ${url ? url.origin : 'relative path'}`);
}
