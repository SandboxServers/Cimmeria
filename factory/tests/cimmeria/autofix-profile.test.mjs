// The Cimmeria autofix profile (L1/D-FR6): the opt-in comes only from FACTORY_AUTOFIX_USERS or a label.
// Stands in for the two donor cases in factory-3.test.mjs that FR-19 skips because they set FACTORY_REVIEWERS.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autofixOn, autofixUsers } from '../../lib/config.mjs';
import { route } from '../../lib/routes.mjs';

test('autofixOn: the user list, the opt-in label and the opt-out label', () => {
  const env = { FACTORY_AUTOFIX_USERS: 'fixture-maintainer' };
  assert.deepEqual(autofixUsers(env), ['fixture-maintainer']);
  assert.equal(autofixOn({ labels: [], author: 'fixture-maintainer' }, env), true);
  assert.equal(autofixOn({ labels: [], author: 'stranger' }, env), false);
  assert.equal(autofixOn({ labels: ['factory:autofix'], author: 'stranger' }, env), true, 'an explicit label still opts in');
  assert.equal(autofixOn({ labels: ['factory:no-autofix', 'factory:autofix'], author: 'fixture-maintainer' }, env), false, 'opt-out wins');
  assert.equal(autofixOn({ labels: ['factory:no-autofix'], author: 'fixture-maintainer' }, env), false, 'opt-out beats the user list');
  assert.equal(autofixOn({ labels: [], author: undefined }, env), false);
  assert.equal(autofixOn({ labels: [], author: 'fixture-maintainer' }, { FACTORY_REVIEWERS: 'fixture-maintainer' }), false, 'reviewers are not autofix users');
});

test('pull_request: the subject carries autofix for a listed author and noAutofix for the opt-out label', () => {
  const env = { FACTORY_AUTOFIX_USERS: 'fixture-maintainer' };
  const repo = { full_name: 'o/r' };
  const ev = (labels) => ({ action: 'opened', sender: { login: 'fixture-maintainer', type: 'User' }, repository: repo, pull_request: { number: 3, draft: false, user: { login: 'fixture-maintainer' }, labels: labels.map((name) => ({ name })), head: { ref: 'feat/x', sha: 'a', repo } } });
  assert.equal(route('pull_request', ev([]), { env }).wake[0].subject.autofix, true);
  const off = route('pull_request', ev(['factory:no-autofix']), { env }).wake[0].subject;
  assert.equal(off.noAutofix, true);
  assert.equal(off.autofix, undefined);
  assert.equal(route('pull_request', ev([]), { env: { FACTORY_REVIEWERS: 'fixture-maintainer' } }).wake[0].subject.autofix, undefined, 'FACTORY_REVIEWERS alone does not opt in');
});
