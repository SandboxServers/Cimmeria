// C36 (FR-65): a fixed remedy for every rejection code. It is pure: it reads no file, clock or network and makes
// no request. `why` is the "Raised when" cell of docs/architecture/factory.md § Rejection codes, with the backticks removed.
// `toClear` says what a person or the owner must do before the same gate can pass; it never names a command.

export const LAST_RESORT = 'Ask a maintainer on the thread.';

const UNKNOWN = Object.freeze({ why: 'Unknown rejection code.', toClear: 'A maintainer reads the run log.' });

export const REMEDIES = Object.freeze({
  MODE_OFF: Object.freeze({
    why: 'The mode is off, or the bot login is missing; no GitHub call is made',
    toClear: 'The owner sets the factory mode and the bot login; activation is owner-only.',
  }),
  PAUSED: Object.freeze({
    why: 'The pause variable is 1, missing or malformed, the environment variable is 1, policy.json paused is true, or the pause state cannot be read',
    toClear: 'A maintainer clears the factory pause once its reason is fixed.',
  }),
  BOT_LOOP: Object.freeze({
    why: 'The event comes from a bot or carries a factory marker',
    toClear: 'A person acts on the thread; the factory never answers a bot or its own marker.',
  }),
  UNTRUSTED_ACTOR: Object.freeze({
    why: 'The event has no sender login, or comes from a fork PR',
    toClear: 'A maintainer repeats the action from the base repository.',
  }),
  UNSUPPORTED_ROUTE: Object.freeze({
    why: 'The event or label is not supported (a label other than the opt-in label is refused from the payload)',
    toClear: 'Use a supported event or the opt-in label.',
  }),
  NOT_OPTED_IN: Object.freeze({
    why: 'The issue does not carry the opt-in label',
    toClear: 'A maintainer adds the opt-in label.',
  }),
  UNAUTHORIZED_APPROVAL: Object.freeze({
    why: 'The approver does not hold an approver role',
    toClear: 'A person with an approver role re-applies the opt-in label.',
  }),
  STALE_APPROVAL: Object.freeze({
    why: 'The issue is closed, the generation is old, or the body or policy changed since approval',
    toClear: 'Reopen the issue if it is closed, then a person with an approver role re-applies the opt-in label to start a new generation.',
  }),
  INCOMPLETE_PACKET: Object.freeze({
    why: 'The title is empty, the body has fewer than 20 non-whitespace characters, or the kind has no allowed paths',
    toClear: 'Give the issue a title, a body of at least 20 characters and a kind that has allowed paths.',
  }),
  UNSUPPORTED_KIND: Object.freeze({
    why: 'The kinds conflict, or a kind is not in the vocabulary',
    toClear: 'Keep exactly one kind label from the vocabulary.',
  }),
  PACKET_FORM_INCOMPLETE: Object.freeze({
    why: 'The packet form is missing a required section, a value is invalid, open questions remain, or a needed decision is not linked',
    toClear: 'Fill in each section the needs-info comment lists, then a person with an approver role re-applies the opt-in label.',
  }),
  RESEARCH_FORM_INCOMPLETE: Object.freeze({
    why: 'The research form is missing a required section, a value is invalid, open questions remain, or a needed decision is not linked',
    toClear: 'Fill in each section the needs-info comment lists, then a person with an approver role re-applies the opt-in label.',
  }),
  DOCS_FORM_INCOMPLETE: Object.freeze({
    why: 'The docs form is missing a required section, a value is invalid, open questions remain, or a needed decision is not linked',
    toClear: 'Fill in each section the needs-info comment lists, then a person with an approver role re-applies the opt-in label.',
  }),
  CHORE_FORM_INCOMPLETE: Object.freeze({
    why: 'The chore form is missing a required section, a value is invalid, open questions remain, or a needed decision is not linked',
    toClear: 'Fill in each section the needs-info comment lists, then a person with an approver role re-applies the opt-in label.',
  }),
  UNSUPPORTED_COMMAND: Object.freeze({
    why: 'The command is denied, or its class is not allowed in the mode',
    toClear: 'Use a command the current mode allows.',
  }),
  MALFORMED_RESULT: Object.freeze({
    why: 'The model result is not well formed (for example, effects is not an array)',
    toClear: 'Nothing was published; re-apply the opt-in label to run again.',
  }),
  OP_NOT_ALLOWED: Object.freeze({
    why: 'A write operation is not in the approved scope',
    toClear: 'Nothing was written; a maintainer checks the approved scope.',
  }),
  LABEL_NOT_ALLOWED: Object.freeze({
    why: 'An added label is not addable, or a removed label is not owned',
    toClear: 'Nothing was written; the owner widens the label vocabulary if the label should be allowed.',
  }),
  PROHIBITED_PATH: Object.freeze({
    why: 'A path escapes the repository, is factory control, or is owner-gated',
    toClear: 'Change only paths the kind allows; factory control and owner-gated paths need a person.',
  }),
  DUPLICATE_EFFECT: Object.freeze({
    why: 'Reserved for a repeated effect; a repeated effect is dropped, never rejected',
    toClear: 'Nothing to clear: the effect was already applied.',
  }),
  DUPLICATE_EVENT: Object.freeze({
    why: 'A completed claim, or an unexpired claimed or recovering claim, already exists',
    toClear: 'Nothing to clear: wait for the running claim to finish or expire.',
  }),
  UNSUPPORTED_CAPABILITY: Object.freeze({
    why: 'The agent needs a capability that is not available (see below)',
    toClear: 'The owner makes the capability available; that is a policy change.',
  }),
});

/** remedyFor: the remedy of a rejection code; a code with no entry gets the UNKNOWN remedy and the last resort. */
export function remedyFor(code) {
  const known = typeof code === 'string' && Object.hasOwn(REMEDIES, code);
  const entry = known ? REMEDIES[code] : UNKNOWN;
  return { code: known ? code : 'UNKNOWN', why: entry.why, toClear: entry.toClear, lastResort: LAST_RESORT };
}
