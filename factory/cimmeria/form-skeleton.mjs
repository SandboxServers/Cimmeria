// Factory issue templates (campaign factory-issue-templates, IT-06): body skeleton for each issue form (contract C6).
// Builds on the map loader and option lookup in form-check.mjs (C2). The CLI only writes to stdout or stderr. It never spawns a process.
import { pathToFileURL } from 'node:url';
import { fieldOptions, loadMap } from './form-check.mjs';

/** The issue body skeleton of one form: a `###` heading per field, each with the body the author fills in. */
export function renderSkeleton(formId, map = loadMap()) {
  if (!Object.hasOwn(map.forms, formId)) throw new Error(`unknown form: ${formId}`);
  return map.forms[formId].fields.map((field) => `### ${field.label}\n\n${fieldBody(field, map)}\n\n`).join('');
}

/** The skeleton body of one field: a hint for a dropdown, the option list for checkboxes, the default text otherwise. */
function fieldBody(field, map) {
  if (field.type === 'dropdown') {
    const options = fieldOptions(field, map).join(' | ');
    return field.multiple ? `<!-- one or more, comma separated: ${options} -->` : `<!-- one of: ${options} -->`;
  }
  if (field.type === 'checkboxes') return fieldOptions(field, map).map((option) => `- [ ] ${option}`).join('\n');
  return field.value ?? '';
}

// CLI: node factory/cimmeria/form-skeleton.mjs <form> prints the skeleton. An unknown form exits 2.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.stdout.write(renderSkeleton(process.argv[2]));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}
