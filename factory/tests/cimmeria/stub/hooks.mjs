// FR-42: the loader hook for register.mjs. It sends node:child_process and child_process to child-process.mjs,
// except from child-process.mjs itself, which needs the real module.
const STUB_URL = new URL('./child-process.mjs', import.meta.url).href;
const NAMES = new Set(['node:child_process', 'child_process']);

export async function resolve(specifier, context, nextResolve) {
  if (NAMES.has(specifier) && context.parentURL !== STUB_URL) return { url: STUB_URL, shortCircuit: true };
  return nextResolve(specifier, context);
}
