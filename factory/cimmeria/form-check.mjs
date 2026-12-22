// Factory issue templates (campaign factory-issue-templates, IT-03): issue-form validator and refusal gate (contract C3).
// Builds on the section parser (sections.mjs, C1) and the map (issue-forms.json, C2). The only I/O is the map read in
// loadMap and the one GET in checkDecision, made through the caller's `gh`.
import { readFileSync } from 'node:fs';
import { isEmpty, normHeading, parseChecks, parseRefs, parseSections, sectionValue, singleRef } from './sections.mjs';

/** The refusal code of each strict form (D-IT5). `INCOMPLETE_PACKET` is not reused. */
export const FORM_REFUSALS = Object.freeze({
  packet: 'PACKET_FORM_INCOMPLETE',
  research: 'RESEARCH_FORM_INCOMPLETE',
  docs: 'DOCS_FORM_INCOMPLETE',
  chore: 'CHORE_FORM_INCOMPLETE',
});
/** The refusal code of a human form: campaign, wave and decision issues are rolled up, not worked. */
export const HUMAN_REFUSAL = 'UNSUPPORTED_KIND';

const DESCRIPTION_MIN = 20;
const NEEDS_DECISION = normHeading('Needs a client patch');
/** The advisor added to the form facts when a selected system has `authority`. */
const AUTHORITY_ADVISOR = 'server-authority-enforcer';
/** A one-line value that cannot open markup, a fence or a container, so it cannot hide the lines after it. */
const PLAIN_VALUE = /^[\w#][\w#,.:/ -]*$/;

let cachedMap = null;

/** The parsed issue-forms.json map, read once. */
export function loadMap() {
  cachedMap ??= JSON.parse(readFileSync(new URL('./issue-forms.json', import.meta.url), 'utf8'));
  return cachedMap;
}

/** The option strings of a dropdown or checkbox field: its own options, the named map list, or the system names. */
export function fieldOptions(field, map) {
  if (field.options) return field.options;
  if (field.optionsFrom === 'systems') return Object.keys(map.systems);
  return map.options[field.optionsFrom] ?? [];
}

/**
 * Which form an issue is filed as. The first rule that matches wins: the issue type, the first section's heading,
 * then any section heading. Forms are tried in map order.
 */
export function identifyForm(parsed, issue, map) {
  const typeName = issue?.type?.name;
  const byType = Object.entries(map.forms).find(([, form]) => form.issueType && form.issueType === typeName);
  if (byType) return { form: byType[0], via: 'type' };
  const first = parsed.sections[0]?.norm;
  const byFirst = Object.entries(map.forms).find(([, form]) => first !== undefined && first === normHeading(form.signature));
  if (byFirst) return { form: byFirst[0], via: 'first-heading' };
  const norms = new Set(parsed.sections.map((section) => section.norm));
  const byAny = Object.entries(map.forms).find(([, form]) => norms.has(normHeading(form.signature)));
  if (byAny) return { form: byAny[0], via: 'any-heading' };
  return { form: 'freeform', via: 'none' };
}

/** A decision ref when the form needs a decision and the decision field holds exactly one valid ref; else null. */
export function decisionRef(formId, parsed, map, repo) {
  const form = map.forms[formId];
  if (!form || form.mode === 'human' || !needsDecision(form, parsed)) return null;
  return singleRef(valueOf(parsed, form, 'decision'), repo);
}

/** Validate a parsed body against one form. Pure: the decision result is passed in through `opts.decision`. */
export function validateForm(formId, parsed, map, opts = {}) {
  if (formId === 'freeform') {
    return { form: 'freeform', mode: 'soft', ok: true, code: null, missing: [], fields: {},
      gaps: [{ key: 'template', label: null, why: 'absent' }] };
  }
  const form = map.forms[formId];
  if (form.mode === 'human') {
    return { form: formId, mode: 'human', ok: false, code: HUMAN_REFUSAL, missing: [], gaps: [], fields: {} };
  }
  const needs = needsDecision(form, parsed);
  const fields = {};
  const items = [];
  for (const field of form.fields) {
    const result = checkField(field, { parsed, map, opts, needs });
    if (result.item) items.push(result.item);
    if (result.value !== undefined) fields[field.key] = result.value;
  }
  if (form.mode === 'soft') {
    return { form: formId, mode: 'soft', ok: true, code: null, missing: [], gaps: items, fields };
  }
  const ok = items.length === 0;
  return { form: formId, mode: 'strict', ok, code: ok ? null : FORM_REFUSALS[formId], missing: items, gaps: [], fields };
}

/**
 * Read the decision issue. It counts only when it is closed as completed, is not a pull request and is a Decision
 * form. Any throw fails closed.
 */
export async function checkDecision({ gh, ref, map = loadMap() }) {
  try {
    const issue = await gh.req('GET', `/repos/{repo}/issues/${ref}`);
    const ok = !issue.pull_request && issue.state === 'closed' && issue.state_reason === 'completed'
      && identifyForm(parseSections(issue.body), issue, map).form === 'decision';
    return { ref, ok: ok === true };
  } catch {
    return { ref, ok: false };
  }
}

/** The refusal gate: identify the form, read the decision when one is needed, then validate. */
export async function formGate({ issue, gh, repo = gh?.repo, map = loadMap() }) {
  const parsed = parseSections(issue?.body);
  const { form: formId } = identifyForm(parsed, issue, map);
  if (formId === 'freeform') {
    const result = validateForm('freeform', parsed, map);
    return { ok: true, form: { form: 'freeform', mode: result.mode, kind: null, fields: {}, gaps: result.gaps } };
  }
  const form = map.forms[formId];
  if (form.mode === 'human') {
    return { ok: false, code: HUMAN_REFUSAL, reason: 'campaign, wave and decision issues are rolled up, not worked', missing: [] };
  }
  const ref = decisionRef(formId, parsed, map, repo);
  const decision = ref === null ? undefined : await checkDecision({ gh, ref, map });
  const result = validateForm(formId, parsed, map, { repo, decision });
  if (!result.ok) {
    const list = result.missing.map((m) => `${m.key}: ${m.why}`).join('; ');
    return {
      ok: false,
      code: result.code,
      reason: `${formId} form: ${result.missing.length} missing (${list})`,
      missing: result.missing,
    };
  }
  return { ok: true, form: { form: formId, mode: result.mode, kind: formKind(form, result, issue?.body), fields: result.fields, gaps: result.gaps } };
}

/**
 * The one-line form facts for the triage prompt, or null for a freeform or human form. Built from map options only, so
 * no body text reaches it. Strict forms print `gaps=none`, since admission already refused any gap.
 */
export function formFacts(context, map = loadMap(), opts = {}) {
  const parsed = parseSections(context?.body);
  const { form: formId } = identifyForm(parsed, {}, map);
  if (formId === 'freeform' || map.forms[formId].mode === 'human') return null;
  const form = map.forms[formId];
  const result = validateForm(formId, parsed, map, opts);
  const picked = result.fields.systems ?? [];
  const kind = formKind(form, result, context?.body) ?? '-';
  const advisors = [];
  for (const [name, system] of Object.entries(map.systems)) {
    if (picked.includes(name) && system.advisor && !advisors.includes(system.advisor)) advisors.push(system.advisor);
  }
  if (picked.some((name) => map.systems[name]?.authority === true) && !advisors.includes(AUTHORITY_ADVISOR)) {
    advisors.push(AUTHORITY_ADVISOR);
  }
  const gaps = result.mode === 'strict'
    ? 'none'
    : result.gaps.map((gap) => `${gap.key}:${gap.why}`).join(', ') || 'none';
  return `Form facts (deterministic): form=${formId}; kind=${kind}; systems=${picked.join(', ') || '-'}; `
    + `advisors=${advisors.join(', ') || '-'}; lab=${result.fields.lab ?? 'none'}; host=${result.fields.host ?? '-'}; `
    + `gaps=${gaps}`;
}

/**
 * True when the body starts with the form's own fields, in form order and with plain one-line values, down to the
 * heading that decides the kind: `kindFrom` (packet), else the first field. Nothing stands before that heading that
 * could hide it, so GitHub shows it to the approver whatever follows. Blank lines are skipped.
 */
export function headShowsKind(body, form) {
  const rows = String(body ?? '').replace(/^\uFEFF/, '').split(/\r\n?|\n/).filter((line) => /[^ \t]/.test(line));
  const last = form.kindFrom ? form.fields.findIndex((field) => field.key === form.kindFrom) : 0;
  return form.fields.slice(0, last + 1).every((field, i) => rows[2 * i] === `### ${field.label}`
    && (i === last || PLAIN_VALUE.test(rows[2 * i + 1] ?? '')));
}

/** The form's kind, or null when it has none or when a strict form does not show it (headShowsKind, D-IT17). */
function formKind(form, result, body) {
  if (form.mode === 'strict' && !headShowsKind(body, form)) return null;
  return result.fields['work-kind'] ?? form.kind ?? null;
}

function valueOf(parsed, form, key) {
  const field = form.fields.find((f) => f.key === key);
  return field ? sectionValue(parsed, field.label) : undefined;
}

function needsDecision(form, parsed) {
  const client = valueOf(parsed, form, 'client');
  if (normHeading(client) === NEEDS_DECISION) return true;
  const escalation = valueOf(parsed, form, 'escalation');
  return parseChecks(escalation ?? '').some((item) => item.checked);
}

const pass = (value) => ({ item: null, value });
const fail = (field, why) => ({ item: { key: field.key, label: field.label, why }, value: undefined });

/** One field's verdict: `item` is the gap or missing entry (or null), `value` the entry for `fields` (or undefined). */
function checkField(field, { parsed, map, opts, needs }) {
  if (parsed.duplicates.includes(normHeading(field.label))) return fail(field, 'duplicate');
  const value = sectionValue(parsed, field.label);
  const required = field.need === 'req' || field.need === 'gap';
  if (field.need === 'empty') {
    return isEmpty(value, { emptyWords: map.emptyWords }) ? pass(undefined) : fail(field, 'questions-open');
  }
  if (field.need === 'cond') {
    if (needs && opts.decision?.ok !== true) return fail(field, 'needs-decision');
    if (isEmpty(value, { emptyWords: map.emptyWords })) return pass(undefined);
    const ref = singleRef(value, opts.repo);
    return ref === null ? fail(field, 'invalid') : pass(ref);
  }
  if (value === undefined) return required ? fail(field, 'absent') : pass(undefined);
  if (isEmpty(value, { noneValid: field.noneValid, emptyWords: map.emptyWords })) {
    return required ? fail(field, 'empty') : pass(undefined);
  }
  if (field.type === 'checkboxes') {
    const options = fieldOptions(field, map);
    const checked = parseChecks(value).filter((item) => item.checked).map((item) => matchOption(item.text, options));
    return pass(checked.filter(Boolean));
  }
  return checkValue(field, value.trim(), value, { map, opts });
}

/** The value checks of a non-empty field, in contract order. */
function checkValue(field, text, raw, { map, opts }) {
  if (field.key === 'description' && raw.replace(/\s/g, '').length < DESCRIPTION_MIN) return fail(field, 'invalid');
  if (field.pattern && !new RegExp(field.pattern).test(text)) return fail(field, 'invalid');
  if (field.ref === 'issue') {
    const ref = singleRef(text, opts.repo);
    return ref === null ? fail(field, 'invalid') : pass(ref);
  }
  if (field.ref === 'issue-list') {
    if (text.toLowerCase() === 'none') return pass([]);
    const { refs, invalid } = parseRefs(text, opts.repo);
    return refs.length > 0 && invalid.length === 0 ? pass(refs) : fail(field, 'invalid');
  }
  if (field.type === 'dropdown') return checkDropdown(field, text, map);
  return pass(field.pattern ? text : undefined);
}

function checkDropdown(field, text, map) {
  // GitHub rejects a dropdown option spelled "None", so the web option is "No lab". The stored value stays `none`.
  if (field.key === 'lab' && ['none', 'no lab'].includes(text.toLowerCase())) return pass('none');
  const options = fieldOptions(field, map);
  const parts = field.multiple ? splitList(text, options) : [text];
  const picked = parts.map((part) => matchOption(part, options));
  if (picked.some((option) => option === undefined)) return fail(field, 'invalid');
  for (const option of picked) {
    if (field.forbid?.includes(option)) return fail(field, 'invalid');
    if (field.tooBig?.includes(option)) return fail(field, 'too-big');
  }
  return pass(field.multiple ? picked : picked[0]);
}

/** Split a comma list. A piece run is re-joined when it spells one option, so `Social (guild, mail, chat, trade)` stays whole. */
function splitList(text, options) {
  const pieces = text.split(/,\s*/).map((piece) => piece.trim());
  // No option spans more pieces than the longest option, so the window is bounded by it.
  const width = Math.max(1, ...options.map((option) => option.split(/,\s*/).length));
  const parts = [];
  let i = 0;
  while (i < pieces.length) {
    let end = i + 1;
    for (let j = Math.min(pieces.length, i + width); j > i + 1; j--) {
      if (matchOption(pieces.slice(i, j).join(', '), options) !== undefined) {
        end = j;
        break;
      }
    }
    parts.push(pieces.slice(i, end).join(', '));
    i = end;
  }
  return parts;
}

/** The canonical option that equals `text` case-insensitively, or undefined. */
function matchOption(text, options) {
  const wanted = text.toLowerCase();
  return options.find((option) => option.toLowerCase() === wanted);
}
