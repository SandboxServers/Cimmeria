// The route start comment under the live check (FR-41.2). Pilot posts one start comment per wake; the write goes
// through the guard, so a pause set after admission refuses it. That refusal must stop the whole wake, not just
// the comment: waking an agent for a paused factory is what the pause is meant to prevent.

/** Posts each wake's start comment; a write the live check refuses stops the whole wake. */
export async function postStarts(list, post) {
  for (const w of list) {
    try { w.start = await post(w); }
    catch (e) { if (e?.rejection) return e.rejection; console.error(`start comment not posted: ${e.message}`); }
  }
  return null;
}
