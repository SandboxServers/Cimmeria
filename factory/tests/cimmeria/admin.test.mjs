// The repository admin check (D-FW61). The stub gh answers per login from a table and records each call; nothing reaches
// the network.

import test from 'node:test';
import assert from 'node:assert/strict';
import { adminOk, ADMIN_ROLES } from '../../cimmeria/admin.mjs';

// A stub gh: req() returns answers[login] for the login in the permission path, or throws when the answer is an Error.
function stubGh(answers = {}) {
  const calls = [];
  return {
    calls,
    req: async (m, p) => {
      calls.push([m, p]);
      const login = decodeURIComponent(/collaborators\/([^/]+)\//.exec(p)[1]);
      const a = answers[login];
      if (a instanceof Error) throw a;
      return a;
    },
  };
}

test('ADMIN_ROLES is exactly admin', () => {
  assert.deepEqual([...ADMIN_ROLES], ['admin']);
});

test('an admin login is admin', async () => {
  const gh = stubGh({ chief: { role_name: 'admin', permission: 'admin' } });
  assert.equal(await adminOk('chief', gh), true);
  assert.deepEqual(gh.calls, [['GET', '/repos/{repo}/collaborators/chief/permission']]);
});

test('a maintain login is not admin, even with write as the legacy permission', async () => {
  const gh = stubGh({ boss: { role_name: 'maintain', permission: 'write' } });
  assert.equal(await adminOk('boss', gh), false);
});

test('a write login is not admin', async () => {
  const gh = stubGh({ dev: { role_name: 'write', permission: 'write' } });
  assert.equal(await adminOk('dev', gh), false);
});

test('a failed permission read is not admin', async () => {
  const gh = stubGh({ chief: new Error('403') });
  assert.equal(await adminOk('chief', gh), false);
});

test('an empty actor is not admin and makes no call', async () => {
  const gh = stubGh({ chief: { role_name: 'admin' } });
  assert.equal(await adminOk('', gh), false);
  assert.equal(await adminOk(undefined, gh), false);
  assert.equal(gh.calls.length, 0);
});
