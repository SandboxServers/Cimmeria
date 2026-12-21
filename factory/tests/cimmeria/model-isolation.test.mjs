// D-FW63 (C12-FIX): every factory model run loads no repository settings, hooks or MCP servers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER } from '../../lib/routes.mjs';
import { runArgs } from '../../commands/run.mjs';

test('every ROSTER agent runs with user settings only, strict MCP config and the permission flag', () => {
  for (const agent of Object.keys(ROSTER)) {
    const args = runArgs(agent, {}, {}, '{}');
    const at = args.indexOf('--setting-sources');
    assert.notEqual(at, -1, `${agent}: --setting-sources missing`);
    assert.equal(args[at + 1], 'user', `${agent}: --setting-sources is not user`);
    assert.ok(args.includes('--strict-mcp-config'), `${agent}: --strict-mcp-config missing`);
    assert.ok(args.includes('--dangerously-skip-permissions'), `${agent}: --dangerously-skip-permissions missing`);
    assert.equal(args.some((a) => a === '--settings' || a.startsWith('--settings=')), false, `${agent}: --settings passed`);
  }
});
