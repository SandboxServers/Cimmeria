// Factory issue templates (IT-06): drift tests between the issue forms in .github/ISSUE_TEMPLATE and the map (contracts C2, C4).
// The YAML is read with regexes over the fixed shape of C4, so a form that leaves that shape fails here as well.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fieldOptions, loadMap, validateForm } from '../../cimmeria/form-check.mjs';
import { parseSections } from '../../cimmeria/sections.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const TEMPLATE_DIR = join(ROOT, '.github', 'ISSUE_TEMPLATE');
const map = loadMap();
const forms = Object.entries(map.forms);

/** Read a template file with CRLF normalised to LF, so a core.autocrlf=true checkout matches the LF patterns. */
function readTemplate(file) {
  return readFileSync(join(TEMPLATE_DIR, file), 'utf8').replace(/\r\n/g, '\n');
}

/** Split one form file into its top-level text and its body elements, in order (a markdown element has no id). */
function readForm(file) {
  const text = readTemplate(file);
  const [head, ...parts] = text.split(/^  - type: (\w+)$/m);
  const elements = [];
  for (let i = 0; i < parts.length; i += 2) elements.push(readElement(parts[i], parts[i + 1]));
  return { head, elements };
}

function readElement(type, text) {
  if (type === 'markdown') return { type };
  const required = one(text, /^      required: (true|false)$/m);
  const dflt = one(text, /^      default: (\d+)$/m);
  let options;
  if (type === 'dropdown') options = all(text, /^        - "(.*)"$/gm);
  if (type === 'checkboxes') options = all(text, /^        - label: "(.*)"$/gm);
  return {
    type,
    id: one(text, /^    id: (\S+)$/m),
    label: one(text, /^      label: "(.*)"$/m),
    multiple: /^      multiple: true$/m.test(text),
    default: dflt === undefined ? undefined : Number(dflt),
    required: required === undefined ? undefined : required === 'true',
    options,
  };
}

function one(text, pattern) {
  return text.match(pattern)?.[1];
}

function all(text, pattern) {
  return [...text.matchAll(pattern)].map((match) => match[1]);
}

test('form-files-match-map: the templates are the map files, config.yml aside', () => {
  const files = readdirSync(TEMPLATE_DIR).filter((file) => file.endsWith('.yml') && file !== 'config.yml');
  assert.deepEqual(files.sort(), forms.map(([, form]) => form.file).sort());
});

test('top-level: title, issue type and labels match the map, per form', () => {
  for (const [id, form] of forms) {
    const { head } = readForm(form.file);
    assert.equal(one(head, /^title: "(.*)"$/m), form.title, `${id}: title`);
    assert.equal(one(head, /^type: (.+)$/m), form.issueType ?? undefined, `${id}: type`);
    const labels = one(head, /^labels: \[(.*)\]$/m);
    assert.deepEqual(labels === undefined ? [] : JSON.parse(`[${labels}]`), form.labels, `${id}: labels`);
  }
});

test('fields: ids, types, labels, required, multiple, default and options match the map, per form', () => {
  for (const [id, form] of forms) {
    const elements = readForm(form.file).elements.filter((element) => element.type !== 'markdown');
    assert.deepEqual(elements.map((element) => element.id), form.fields.map((field) => field.key), `${id}: ids`);
    form.fields.forEach((field, i) => {
      const element = elements[i];
      const where = `${id}.${field.key}`;
      assert.equal(element.type, field.type, `${where}: type`);
      assert.equal(element.label, field.label, `${where}: label`);
      assert.equal(element.required, field.required, `${where}: required`);
      assert.equal(element.multiple, field.multiple === true, `${where}: multiple`);
      assert.equal(element.default, field.default, `${where}: default`);
      if (field.type === 'dropdown' || field.type === 'checkboxes') {
        assert.deepEqual(element.options, fieldOptions(field, map), `${where}: options`);
      }
    });
  }
});

test('options: no dropdown offers a word GitHub reserves', () => {
  for (const [id, form] of forms) {
    for (const field of form.fields.filter((f) => f.type === 'dropdown')) {
      for (const option of fieldOptions(field, map)) {
        assert.ok(!['none', 'n/a'].includes(option.toLowerCase()), `${id}.${field.key}: ${option}`);
      }
    }
  }
});

test('lab: the web option and the old word both store none', () => {
  for (const word of ['No lab', 'none']) {
    const parsed = parseSections(`### What happened\n\nThe door does not open for anyone.\n\n### Lab usage\n\n${word}\n`);
    assert.equal(validateForm('bug', parsed, map).fields.lab, 'none', word);
  }
});

test('config: blank issues are disabled', () => {
  assert.equal(readTemplate('config.yml'), 'blank_issues_enabled: false\n');
});
