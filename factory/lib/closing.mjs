// The closing line a factory pull request carries for its issue (#118).
// `Closes #n` lets a merge close the issue; `Refs #n` says the pull request is only part of it, so the issue stays open.
// Pure, with no imports: effects.mjs and github.mjs both use it.

/** The factory's line for issue n: Closes unless the implementer said the pull request is only a part (closes === false). */
export const closingLine = (n, closes) => (closes === false ? `Refs #${n}` : `Closes #${n}`);

/**
 * Rewrite every closing keyword for issue n (close/closes/closed, fix/fixes/fixed, resolve/resolves/resolved, with an
 * optional colon) to `Refs #n`. GitHub closes on any such keyword in a pull request body, not only the factory's line,
 * so a stray one in an implementer's prose would defeat `closes: false`.
 * @returns {{ text: string, count: number }}
 */
export function neutraliseClosing(text, n) {
  let count = 0;
  const re = new RegExp(`\\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\\s+#${Number(n)}(?!\\d)`, 'gi');
  const out = String(text ?? '').replace(re, () => { count += 1; return `Refs #${Number(n)}`; });
  return { text: out, count };
}

/**
 * The body with the factory's closing line for issue n set to closingLine(n, closes). Only the factory's own line
 * (exactly `Closes #n` or `Refs #n`, trimmed) is replaced; the rest of the body, including a human's edits, is kept.
 * When closes is false the whole body is also neutralised (see neutraliseClosing). With no such line, the line is appended.
 */
export function setClosingLine(body, n, closes) {
  const want = closingLine(n, closes);
  let text = String(body ?? '');
  if (closes === false) text = neutraliseClosing(text, n).text;
  const own = new Set([`Closes #${Number(n)}`, `Refs #${Number(n)}`]);
  const lines = text.split('\n');
  const found = lines.some((l) => own.has(l.trim()));
  if (found) return lines.map((l) => (own.has(l.trim()) ? want : l)).join('\n');
  return text.trim() ? `${text.replace(/\s+$/, '')}\n\n${want}` : want;
}
