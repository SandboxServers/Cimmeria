// Test helper: makes a stub raw client answer the three live switches. Those reads are not recorded by the stub.
// `raw.vars` is the live state: change it in a test to pause the factory or turn the lane off mid-run.
const VARIABLE = /^\/repos\/\{repo\}\/actions\/variables\/([A-Z_]+)$/;

export function withLive(raw, vars = { FACTORY_PAUSED: '0', FACTORY_CODE: 'on', FACTORY_MODE: 'triage' }) {
  const inner = raw.req;
  raw.vars = vars;
  raw.req = async (method, path, body) => {
    const name = method === 'GET' ? VARIABLE.exec(String(path))?.[1] : undefined;
    if (name === undefined) return inner.call(raw, method, path, body);
    if (!Object.hasOwn(vars, name)) throw Object.assign(new Error(`GET ${path} -> 404: Not Found`), { status: 404 });
    return { name, value: vars[name] };
  };
  return raw;
}
