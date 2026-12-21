// Factory issue templates (campaign factory-issue-templates, IT-09, design § 2.6): the needs-info comment.
// Pure functions only: this module renders the text, the marker and the upsert plan. The caller does the I/O: it reads
// the issue's comments and writes the one comment that the plan names. The text names each missing section by its
// field label and never quotes body text.

/** The kind of notice this module writes. It is the word after `cimmeria-factory:` in the marker. */
export const NOTICE_KIND = 'needs-info';

/** The sentence for each `why` of a missing item. `<label>` is the field label. Pinned by the tests. */
export const WHY_TEXT = Object.freeze({
  absent: 'missing. Add a `### <label>` section.',
  empty: 'empty. Fill it in.',
  invalid: 'not a valid value. Check the format the form asks for.',
  'questions-open': 'not empty. Answer them in the body, or file a Decision issue and link it.',
  'too-big': 'too big for one packet. Split the work into smaller packets.',
  'needs-decision': 'needs a linked, closed Decision issue. Put its number under `Approving decision`.',
  duplicate: 'appears more than once. Keep one section.',
});

/** The first line of the comment: the marker that a later run finds, with the form and the input it was written for. */
export function noticeMarker({ form, inputHash }) {
  return `<!-- cimmeria-factory:${NOTICE_KIND} v=1 form=${form} input=${inputHash} -->`;
}

/** Reads the marker at the start of a comment body. Returns `{ form, inputHash }`, or null when there is none. */
export function parseNoticeMarker(body) {
  if (typeof body !== 'string') return null;
  const m = /^\s*<!-- cimmeria-factory:needs-info v=1 form=([a-z-]+) input=([^\s>]+) -->/.exec(body);
  return m ? { form: m[1], inputHash: m[2] } : null;
}

/** The sentence for one missing item. An unknown `why` gets the generic line, so a new code still renders. */
function whyLine(why, label) {
  if (Object.hasOwn(WHY_TEXT, why)) return WHY_TEXT[why].replaceAll('<label>', () => label);
  return `needs attention (${why}).`;
}

/** The whole comment, LF-separated: the marker, the lead, one bullet per missing item, and the way back. */
export function renderNotice({ form, inputHash, missing = [], optInLabel }) {
  const bullets = missing.map((m) => {
    const label = m.label ?? m.key;
    return `- **${label}**: ${whyLine(m.why, label)}`;
  });
  return [
    noticeMarker({ form, inputHash }),
    `**Factory: needs info.** This ${form} issue can't start until these sections are filled in:`,
    '',
    ...bullets,
    '',
    `Edit the issue body, then ask an approver to re-apply \`${optInLabel}\`.`,
  ].join('\n');
}

/**
 * What to do with the comments on an issue. Only comments by `botLogin` that carry a marker count. No bot marker means
 * create. The first one with the same form and input means nothing to do. Otherwise the first one is edited in place.
 * A missing `botLogin` fails closed: nothing is written.
 */
export function planNotice({ comments, botLogin, form, inputHash, missing, optInLabel }) {
  if (!botLogin) return { action: 'none' };
  const marked = [];
  for (const c of comments ?? []) {
    if (c?.author !== botLogin) continue;
    const parsed = parseNoticeMarker(c.body);
    if (parsed) marked.push({ id: c.id, ...parsed });
  }
  const body = renderNotice({ form, inputHash, missing, optInLabel });
  if (marked.length === 0) return { action: 'create', body };
  const [first] = marked;
  if (first.form === form && first.inputHash === inputHash) return { action: 'none' };
  return { action: 'update', id: first.id, body };
}
