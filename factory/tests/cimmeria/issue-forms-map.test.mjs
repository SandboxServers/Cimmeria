// Factory issue templates (IT-02): drift tests for the label-to-key map (contract C2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const map = JSON.parse(readFileSync(new URL('../../cimmeria/issue-forms.json', import.meta.url), 'utf8'));
const FORM_IDS = ['packet', 'bug', 'research', 'docs', 'chore', 'decision', 'campaign', 'wave'];
const FORMS = FORM_IDS.map((id) => [id, map.forms[id]]);
const OPTION_SOURCES = ['client', 'escalation', 'lab', 'exit', 'systems'];
const FIELD_TYPES = ['input', 'textarea', 'dropdown', 'checkboxes'];
const NEEDS = ['req', 'gap', 'opt', 'cond', 'empty'];
const RESUME_CARD = [
  '<!-- resume -->',
  '**State:** not started',
  '**Next step:**',
  '**Hard rules:**',
  '<!-- /resume -->',
].join('\n') + '\n';

test('form-set: the form ids are exactly the eight, in contract order', () => {
  assert.deepEqual(Object.keys(map.forms), FORM_IDS);
});

test('modes: strict, soft and human per form', () => {
  const modes = Object.fromEntries(FORMS.map(([id, form]) => [id, form.mode]));
  assert.deepEqual(modes, {
    packet: 'strict',
    bug: 'soft',
    research: 'strict',
    docs: 'strict',
    chore: 'strict',
    decision: 'human',
    campaign: 'human',
    wave: 'human',
  });
});

test('labels: each form deep-equals C2 and none is an intake or status label', () => {
  const expected = {
    packet: [],
    bug: ['kind:bug'],
    research: ['question'],
    docs: ['kind:chore', 'documentation'],
    chore: ['kind:chore'],
    decision: ['ready-for-human'],
    campaign: [],
    wave: [],
  };
  for (const [id, form] of FORMS) {
    assert.deepEqual(form.labels, expected[id], `labels of ${id}`);
    assert.ok(!form.labels.includes('intake:untrusted'), `intake:untrusted on ${id}`);
    assert.ok(!form.labels.some((label) => label.startsWith('status:')), `status label on ${id}`);
  }
});

test('issue-types: only packet, bug, campaign and wave carry an issue type', () => {
  const types = Object.fromEntries(FORMS.map(([id, form]) => [id, form.issueType]));
  assert.deepEqual(types, {
    packet: 'Packet',
    bug: 'Bug',
    research: null,
    docs: null,
    chore: null,
    decision: null,
    campaign: 'Campaign',
    wave: 'Wave',
  });
});

test('signature: equals the first field label and is unique per form', () => {
  const signatures = [];
  for (const [id, form] of FORMS) {
    assert.equal(form.signature, form.fields[0].label, `signature of ${id}`);
    signatures.push(form.signature);
  }
  assert.equal(new Set(signatures).size, signatures.length);
});

test('field-shape: keys, enums, option sources, patterns and gap rules', () => {
  for (const [id, form] of FORMS) {
    const keys = form.fields.map((field) => field.key);
    assert.equal(new Set(keys).size, keys.length, `duplicate key in ${id}`);
    for (const field of form.fields) {
      assert.match(field.key, /^[a-z][a-z0-9-]*$/, `key ${field.key} in ${id}`);
      assert.ok(FIELD_TYPES.includes(field.type), `type of ${id}.${field.key}`);
      assert.ok(NEEDS.includes(field.need), `need of ${id}.${field.key}`);
      if (field.optionsFrom !== undefined) {
        assert.ok(OPTION_SOURCES.includes(field.optionsFrom), `optionsFrom of ${id}.${field.key}`);
        if (field.optionsFrom !== 'systems') {
          assert.ok(
            Array.isArray(map.options[field.optionsFrom]) && map.options[field.optionsFrom].length > 0,
            `options.${field.optionsFrom} missing for ${id}.${field.key}`,
          );
        }
      }
      if (field.type === 'dropdown') {
        assert.ok(field.options !== undefined || field.optionsFrom !== undefined, `dropdown ${id}.${field.key} has no options`);
      }
      if (field.pattern !== undefined) {
        assert.doesNotThrow(() => new RegExp(field.pattern), `pattern of ${id}.${field.key}`);
      }
      if (form.mode === 'strict') {
        assert.notEqual(field.need, 'gap', `gap field ${id}.${field.key} on a strict form`);
      }
    }
  }
});

test('required-rule: required is need req, except bug where only description is required', () => {
  for (const [id, form] of FORMS) {
    for (const field of form.fields) {
      if (id === 'bug') {
        assert.equal(field.required, field.key === 'description', `bug.${field.key}`);
      } else {
        assert.equal(field.required, field.need === 'req', `${id}.${field.key}`);
      }
    }
  }
});

test('kinds: packet reads work-kind, bug is bug, chore forms are chore, human forms are null', () => {
  assert.equal(map.forms.packet.kind, null);
  assert.equal(map.forms.packet.kindFrom, 'work-kind');
  assert.equal(map.forms.bug.kind, 'bug');
  for (const id of ['research', 'docs', 'chore']) {
    assert.equal(map.forms[id].kind, 'chore', `kind of ${id}`);
  }
  for (const id of ['decision', 'campaign', 'wave']) {
    assert.equal(map.forms[id].kind, null, `kind of ${id}`);
  }
});

test('packet-fields: the packet keys, in order, are the 22 keys of C2', () => {
  assert.deepEqual(
    map.forms.packet.fields.map((field) => field.key),
    [
      'packet-id', 'part-of', 'depends', 'agent', 'host', 'work-kind', 'description',
      'systems', 'evidence', 'client', 'escalation', 'decision', 'lab', 'files',
      'steps', 'behaviour', 'acceptance', 'verify', 'non-goals', 'questions', 'size', 'exit',
    ],
  );
});

test('resume-default: the campaign resume card is the five C2 lines plus a newline', () => {
  const resume = map.forms.campaign.fields.find((field) => field.key === 'resume');
  assert.equal(resume.value, RESUME_CARD);
});
