// Minimal JSON Schema subset validator for agent outputs.
// Supports: type, enum, required, properties, additionalProperties:false, items, maxLength, pattern, minItems, maxItems, uniqueItems, minimum.
// Kept tiny on purpose: the factory has no npm dependencies.

export function validate(schema, value, path = '$') {
  const errors = [];
  const t = schema.type;
  const types = Array.isArray(t) ? t : t ? [t] : [];
  if (types.length && !types.some((ty) => is(ty, value))) {
    errors.push(`${path}: expected ${types.join('|')}`);
    return errors;
  }
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${path}: not one of ${schema.enum.join(', ')}`);
  if (typeof value === 'string' && schema.maxLength != null && value.length > schema.maxLength) errors.push(`${path}: longer than ${schema.maxLength}`);
  if (typeof value === 'string' && schema.pattern != null && !new RegExp(schema.pattern, 'u').test(value)) errors.push(`${path}: does not match ${schema.pattern}`);
  if (typeof value === 'number' && schema.minimum != null && value < schema.minimum) errors.push(`${path}: below ${schema.minimum}`);
  if (Array.isArray(value)) {
    if (schema.maxItems != null && value.length > schema.maxItems) errors.push(`${path}: more than ${schema.maxItems} items`);
    if (schema.minItems != null && value.length < schema.minItems) errors.push(`${path}: fewer than ${schema.minItems} items`);
    if (schema.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length) errors.push(`${path}: items not unique`);
    if (schema.items) value.forEach((v, i) => errors.push(...validate(schema.items, v, `${path}[${i}]`)));
  }
  if (is('object', value)) {
    for (const k of schema.required ?? []) if (!(k in value)) errors.push(`${path}.${k}: required`);
    const props = schema.properties ?? {};
    for (const [k, v] of Object.entries(value)) {
      if (props[k]) errors.push(...validate(props[k], v, `${path}.${k}`));
      else if (schema.additionalProperties === false) errors.push(`${path}.${k}: not allowed`);
    }
  }
  return errors;
}

function is(type, v) {
  switch (type) {
    case 'object': return v !== null && typeof v === 'object' && !Array.isArray(v);
    case 'array': return Array.isArray(v);
    case 'string': return typeof v === 'string';
    case 'integer': return Number.isInteger(v);
    case 'number': return typeof v === 'number' && Number.isFinite(v);
    case 'boolean': return typeof v === 'boolean';
    case 'null': return v === null;
    default: return false;
  }
}

/**
 * A copy of `value` without the properties `schema` does not know (where it sets
 * additionalProperties: false), and the paths removed. The trusted apply job validates against the
 * default branch's schema; when a pull request adds a field and its agent starts emitting it, apply
 * drops the field it cannot use instead of rejecting the whole result. Consumers roll out first, so
 * nothing apply acts on is ever in a dropped field.
 */
export function stripUnknown(schema, value, path = '$') {
  const stripped = [];
  const walk = (s, v, p) => {
    if (!s || v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return s.items ? v.map((x, i) => walk(s.items, x, `${p}[${i}]`)) : v;
    const props = s.properties ?? {};
    const out = {};
    for (const [k, x] of Object.entries(v)) {
      if (props[k]) out[k] = walk(props[k], x, `${p}.${k}`);
      else if (s.additionalProperties === false) stripped.push(`${p}.${k}`);
      else out[k] = x;
    }
    return out;
  };
  return { value: walk(schema, value, path), stripped };
}

/**
 * Fields an implementer must give when its result is `ready`. Their schemas leave them out of `required`, so a `blocked`
 * run needs only a status and a summary (#91); a ready result without them is refused here, before anything is pushed.
 */
export const READY_FIELDS = Object.freeze({
  'cpp-implementer': ['branch', 'title'],
  'content-builder': ['branch', 'title'],
  'story-writer': ['branch', 'title'],
});

/** Errors for a `ready` result that lacks a field its agent must give. Empty for other statuses and other agents. */
export function readyErrors(agent, value) {
  if (value?.status !== 'ready') return [];
  return (READY_FIELDS[agent] ?? [])
    .filter((k) => typeof value[k] !== 'string' || value[k] === '')
    .map((k) => `$.${k}: required when status is ready`);
}
