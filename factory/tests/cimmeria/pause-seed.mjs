// Test-side pause seed (C42, FR-70 ruling). A missing FACTORY_PAUSED variable is PAUSED (D-FR37), so a fixture that
// states no `variables` would refuse PAUSED before the check it exists to prove. seedUnpaused gives such a fixture the
// unpaused variable '0'. Only tests call it: runTrace, the fake GitHub and the `trace` command still answer a missing
// variable with a 404, so production code fails closed. The name has no .test, so the test glob skips this file.

/** Fixtures left unseeded: they refuse before the live pause read, so running them without the variable guards that order. */
export const UNSEEDED = Object.freeze(['rejections/paused', 'rejections/mode_off']);

/** seedUnpaused(fixture, id): sets state.variables to { FACTORY_PAUSED: '0' } when the state has no `variables` key and `id` is not in UNSEEDED. Mutates and returns `fixture`. */
export function seedUnpaused(fixture, id) {
  if (UNSEEDED.includes(id)) return fixture;
  fixture.state ??= {};
  if (!Object.hasOwn(fixture.state, 'variables')) fixture.state.variables = { FACTORY_PAUSED: '0' };
  return fixture;
}
