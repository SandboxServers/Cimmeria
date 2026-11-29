import assert from 'node:assert/strict';
import { appendFileSync, linkSync, mkdirSync, mkdtempSync, openSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkAttachmentPath, checkAttachments, loadAttachments, MAX_ATTACHMENT_BYTES } from '../attach-lib.mjs';
import { discordClient } from '../discord.mjs';
import { validateEvent } from '../outbox-lib.mjs';

// A throwaway checkout with the allowed folders and every place that must stay closed.
function checkout() {
  const root = mkdtempSync(join(tmpdir(), 'attach-'));
  for (const dir of ['docs/analysis/c1', '.claude/reports/asgard', '.claude/reportsx', '.claude/agents', '.claude/state', '.discord-watch', 'external', 'game', 'src', 'docs-old']) {
    mkdirSync(join(root, dir), { recursive: true });
  }
  const files = [
    'docs/analysis/c1/report.md', 'docs/notes.txt', '.claude/reports/asgard/survey.md', '.claude/reports/asgard/data.json',
    '.claude/reports/asgard/table.csv', '.claude/reports/asgard/shot.png', 'docs/scan.jpg', 'docs/paper.pdf',
    '.claude/state/discord-outbox.jsonl', '.discord-watch/state.json', 'external/dump.md', 'game/DefaultGame.ini',
    'src/lib.rs', 'README.md', 'docs/env-notes.md', 'docs/api-token.md', 'docs/bin.exe', 'docs/script.js',
    'src/notes.md', '.claude/agents/agent.md', '.claude/reportsx/a.md', 'docs-old/a.md',
  ];
  for (const f of files) writeFileSync(join(root, f), `plain fixture text for ${f}\n`);
  return root;
}

test('the allow-list: docs/ and .claude/reports/ with an allowed extension are attached', () => {
  const root = checkout();
  for (const ok of [
    'docs/analysis/c1/report.md', 'docs/notes.txt', '.claude/reports/asgard/survey.md', '.claude/reports/asgard/data.json',
    '.claude/reports/asgard/table.csv', '.claude/reports/asgard/shot.png', 'docs/scan.jpg', 'docs/paper.pdf',
    'docs\\analysis\\c1\\report.md',
  ]) {
    assert.equal(checkAttachmentPath(ok, root).ok, true, ok);
  }
  assert.equal(checkAttachmentPath('docs/analysis/c1/report.md', root).rel, 'docs/analysis/c1/report.md');
});

test('the allow-list is revert-proof: anything outside docs/ and .claude/reports/ is refused', () => {
  const root = checkout();
  for (const no of ['README.md', 'src/lib.rs', 'src/notes.md', 'docsx/report.md', '.claude/agents/agent.md', '.claude/reportsx/a.md', 'docs-old/a.md']) {
    assert.equal(checkAttachmentPath(no, root).ok, false, no);
  }
});

test('traversal, absolute paths and empty segments are refused', () => {
  const root = checkout();
  for (const bad of ['../outside.md', 'docs/../README.md', 'docs/../../etc/hosts', '/docs/notes.txt', 'C:/docs/notes.txt', 'docs//notes.txt', './docs/notes.txt', 'docs/a\0.md', '']) {
    assert.equal(checkAttachmentPath(bad, root).ok, false, JSON.stringify(bad));
  }
});

test('state, watcher, external and game directories are never attached', () => {
  const root = checkout();
  for (const denied of ['.claude/state/discord-outbox.jsonl', '.discord-watch/state.json', 'external/dump.md', 'game/DefaultGame.ini']) {
    const r = checkAttachmentPath(denied, root);
    assert.equal(r.ok, false, denied);
    assert.match(r.errors[0], /never attached|only docs/);
  }
});

test('credential-like names and other extensions are refused', () => {
  const root = checkout();
  assert.equal(checkAttachmentPath('docs/env-notes.md', root).ok, false);
  assert.equal(checkAttachmentPath('docs/api-token.md', root).ok, false);
  assert.equal(checkAttachmentPath('docs/bin.exe', root).ok, false);
  assert.equal(checkAttachmentPath('docs/script.js', root).ok, false);
  assert.equal(checkAttachmentPath('docs/missing.md', root).ok, false);
  assert.equal(checkAttachmentPath('docs/analysis', root).ok, false); // a directory is not a file
});

// Each link kind is its own case. A kind the host cannot create is skipped; a junction needs no privilege on Windows,
// so that case runs there on every host.
const LINK_KINDS = [
  ['file symlink to a file outside the allow-list', 'file', (root) => [join(root, 'external', 'dump.md'), join(root, 'docs', 'link.md')], 'docs/link.md'],
  ['file symlink to a file inside the checkout', 'file', (root) => [join(root, 'docs', 'notes.txt'), join(root, 'docs', 'alias.txt')], 'docs/alias.txt'],
  ['directory symlink into a denied folder', 'dir', (root) => [join(root, 'external'), join(root, 'docs', 'linkdir')], 'docs/linkdir/dump.md'],
  ['directory junction into a denied folder', 'junction', (root) => [join(root, 'external'), join(root, 'docs', 'junc')], 'docs/junc/dump.md'],
];
for (const [label, type, make, target] of LINK_KINDS) {
  test(`a ${label} is refused`, (t) => {
    const root = checkout();
    const [linkTarget, linkPath] = make(root);
    try {
      symlinkSync(linkTarget, linkPath, type);
    } catch (error) {
      return t.skip(`this host cannot create a ${type} link (${error.code})`);
    }
    assert.equal(checkAttachmentPath(target, root).ok, false, target);
  });
}

test('files over 5 MB are refused and a list holds at most three', () => {
  const root = checkout();
  writeFileSync(join(root, 'docs', 'big.md'), Buffer.alloc(MAX_ATTACHMENT_BYTES + 1));
  writeFileSync(join(root, 'docs', 'edge.md'), Buffer.alloc(MAX_ATTACHMENT_BYTES));
  assert.equal(checkAttachmentPath('docs/big.md', root).ok, false);
  assert.equal(checkAttachmentPath('docs/edge.md', root).ok, true);
  assert.equal(checkAttachments(['docs/notes.txt', 'docs/analysis/c1/report.md', 'docs/paper.pdf', 'docs/scan.jpg'], root).ok, false);
  assert.equal(checkAttachments(['docs/notes.txt', 'docs/paper.pdf', 'docs/scan.jpg'], root).ok, true);
});

test('a report full of git SHAs and hex ids passes the secret scan', () => {
  const root = checkout();
  const shas = Array.from({ length: 40 }, (_, i) => `${i.toString(16).padStart(2, '0')}`.repeat(20)).join('\n');
  const report = `# Survey\n\nBase commit ${'a1b2c3d4'.repeat(5)}, merged as ${'0f'.repeat(20)}.\n\n${shas}\n`;
  writeFileSync(join(root, 'docs', 'shas.md'), report);
  writeFileSync(join(root, '.claude', 'reports', 'asgard', 'hashes.csv'), `sha,${'9'.repeat(40)}\nsha,${'e'.repeat(40)}\n`);
  const loaded = loadAttachments(['docs/shas.md', '.claude/reports/asgard/hashes.csv'], root);
  assert.equal(loaded.ok, true, loaded.errors.join('; '));
  assert.equal(loaded.files.length, 2);
});

test('each real token shape is refused at post time and the match is never returned', () => {
  const root = checkout();
  const bot = ['A'.repeat(24), 'B'.repeat(6), 'C'.repeat(27)].join('.');
  const cases = {
    'docs/leak-bot.md': `bot ${bot}`,
    'docs/leak-bearer.md': `Authorization: Bearer ${'d'.repeat(20)}`,
    'docs/leak-auth.md': `authorization = "Basic ${'Zm9vOmJhcg'.repeat(2)}"`,
    'docs/leak-key.txt': `-----BEGIN ${'RSA '}PRIVATE KEY-----`,
    'docs/leak-label.md': `api_key: ${'f'.repeat(24)}`,
    'docs/leak-value.md': `secret = ${'g'.repeat(24)}`,
    'docs/leak-json.json': `{"token": "${'x1y2z3'.repeat(4)}"}`,
    'docs/leak-bot26.md': `bot ${['A'.repeat(26), 'B'.repeat(6), 'C'.repeat(27)].join('.')}`,
    'docs/leak-bot7.md': `bot ${['A'.repeat(24), 'B'.repeat(7), 'C'.repeat(27)].join('.')}`,
    'docs/leak-cfg.md': `DISCORD_BOT_TOKEN=${'h'.repeat(30)}`,
    // Synthetic fake provider tokens (no label, no assignment): the prefix alone must be refused.
    'docs/leak-ghp.md': `see ghp_${'x'.repeat(36)} in the log`,
    // A provider prefix behind an identifier (no word boundary before it) is still a token.
    'docs/leak-ghp-prefixed.md': `MY_ghp_${'x'.repeat(36)}`,
    'docs/leak-github-pat.md': `github_pat_${'y'.repeat(30)}`,
    'docs/leak-slack.md': `xoxb-${'z'.repeat(20)}`,
    'docs/leak-aws.md': `AWS_SECRET_ACCESS_KEY=${'k'.repeat(40)}`,
    'docs/leak-pgp.txt': '-----BEGIN PGP PRIVATE KEY BLOCK-----',
  };
  for (const [name, text] of Object.entries(cases)) {
    writeFileSync(join(root, name), text);
    const loaded = loadAttachments([name], root);
    assert.equal(loaded.ok, false, name);
    assert.deepEqual(loaded.files, []);
    assert.equal(loaded.errors.length, 1, name);
    assert.ok(!loaded.errors.join(' ').includes(text.slice(0, 20)), 'the match is not printed');
  }
  // A binary attachment is not text-scanned and is read as bytes.
  writeFileSync(join(root, 'docs', 'clean.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1]));
  assert.equal(loadAttachments(['docs/clean.png'], root).files[0].name, 'clean.png');
});

test('alternate data streams, colons, 8.3 short names and trailing dots or spaces are refused', () => {
  const root = checkout();
  // Real files with these names make the refusal the rule itself, not a missing file (a colon name exists on Linux only).
  writeFileSync(join(root, 'docs', 'MY-CRE~1.TXT'), 'plain fixture text\n');
  if (process.platform !== 'win32') writeFileSync(join(root, 'docs', 'a:b.md'), 'plain fixture text\n');
  // On NTFS a name with a colon is a real alternate data stream of notes.txt, the one the colon rule must refuse.
  if (process.platform === 'win32') writeFileSync(join(root, 'docs', 'notes.txt:a.md'), 'hidden fixture text\n');
  for (const bad of ['docs/notes.txt:a.md', 'docs/a:b.md', 'docs/MY-CRE~1.TXT', 'docs/notes.txt.', 'docs/analysis./report.md']) {
    assert.equal(checkAttachmentPath(bad, root).ok, false, bad);
  }
});

test('a hard link to a file elsewhere in the checkout is refused at post time', (t) => {
  const root = checkout();
  try {
    linkSync(join(root, 'docs', 'notes.txt'), join(root, 'docs', 'ln.md'));
  } catch (error) {
    return t.skip(`this host cannot create a hard link (${error.code})`);
  }
  assert.equal(checkAttachmentPath('docs/ln.md', root).ok, true);
  assert.equal(loadAttachments(['docs/ln.md'], root).ok, false);
});

test('UTF-16 text is refused, since the UTF-8 scan cannot see a secret in it', () => {
  const root = checkout();
  writeFileSync(join(root, 'docs', 'u16.txt'), Buffer.from(`api_key: ${'x'.repeat(30)}`, 'utf16le'));
  const loaded = loadAttachments(['docs/u16.txt'], root);
  assert.equal(loaded.ok, false);
  assert.match(loaded.errors[0], /UTF-8/);
});

test('the attachments of one post together stay within 8 MB', () => {
  const root = checkout();
  writeFileSync(join(root, 'docs', 'big1.md'), Buffer.alloc(MAX_ATTACHMENT_BYTES));
  writeFileSync(join(root, 'docs', 'big2.md'), Buffer.alloc(MAX_ATTACHMENT_BYTES));
  writeFileSync(join(root, 'docs', 'three.md'), Buffer.alloc(3 * 1024 * 1024));
  assert.equal(checkAttachments(['docs/big1.md', 'docs/big2.md', 'docs/notes.txt'], root).ok, false);
  assert.equal(checkAttachments(['docs/big1.md', 'docs/three.md'], root).ok, true);
});

test('the total is measured on the bytes loaded: files that grow after the list check count in full', () => {
  const root = checkout();
  const names = ['docs/grow1.md', 'docs/grow2.md', 'docs/grow3.md'];
  for (const n of names) writeFileSync(join(root, n), Buffer.alloc(2 * 1024 * 1024, 'a'));
  assert.equal(checkAttachments(names, root).ok, true);
  // Each file grows to 4.5 MB between the list check and its open: 13.5 MB loaded, over the 8 MB total.
  const grow = (p) => {
    appendFileSync(p, Buffer.alloc(Math.floor(2.5 * 1024 * 1024), 'b'));
    return openSync(p, 'r');
  };
  const loaded = loadAttachments(names, root, { openFile: grow });
  assert.equal(loaded.ok, false);
  assert.ok(loaded.errors.some((e) => e.includes('over 8 MB')), loaded.errors.join('; '));
});

test('a file that cannot be opened at post time is an attachment error, not a throw', () => {
  const root = checkout();
  writeFileSync(join(root, 'docs', 'locked.md'), 'plain text\n');
  const busy = () => {
    throw Object.assign(new Error('busy'), { code: 'EBUSY' });
  };
  const loaded = loadAttachments(['docs/locked.md'], root, { openFile: busy });
  assert.equal(loaded.ok, false);
  assert.deepEqual(loaded.files, []);
  assert.match(loaded.errors[0], /could not be opened/);
});

test('a read that fails after the checks is an attachment error, not a throw', () => {
  const root = checkout();
  writeFileSync(join(root, 'docs', 'unreadable.md'), 'plain text\n');
  // A write-only handle passes the fstat check but cannot be read, like a file that was locked mid-post.
  const writeOnly = (path) => openSync(path, 'a');
  const loaded = loadAttachments(['docs/unreadable.md'], root, { openFile: writeOnly });
  assert.equal(loaded.ok, false);
  assert.deepEqual(loaded.files, []);
  assert.match(loaded.errors[0], /could not be read/);
});

test('a Discord webhook URL in a text attachment is refused and no part of it is printed', () => {
  const root = checkout();
  const token = 'Q'.repeat(40);
  writeFileSync(join(root, 'docs', 'leak-webhook.md'), `hook https://discord.com/api/webhooks/100000000000000001/${token}\n`);
  const loaded = loadAttachments(['docs/leak-webhook.md'], root);
  assert.equal(loaded.ok, false);
  assert.deepEqual(loaded.files, []);
  assert.match(loaded.errors[0], /contains a Discord webhook URL/);
  assert.ok(!loaded.errors.join(' ').includes(token.slice(0, 10)), 'the token is not printed');
});

test('a Discord webhook URL pasted without a scheme is refused too', () => {
  const root = checkout();
  const token = 'Q'.repeat(40);
  writeFileSync(join(root, 'docs', 'leak-webhook-bare.md'), `hook discord.com/api/webhooks/100000000000000001/${token}\n`);
  const loaded = loadAttachments(['docs/leak-webhook-bare.md'], root);
  assert.equal(loaded.ok, false);
  assert.match(loaded.errors[0], /contains a Discord webhook URL/);
});

test('queueing an event validates --attach and keeps the repo path on the event', () => {
  const root = checkout();
  const ok = validateEvent({ kind: 'research-result', title: 'Survey', attach: ['.claude/reports/asgard/survey.md'], request: '100000000000000001', refs: 'docs/analysis/c1/report.md' }, { root });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.event.attachments, ['.claude/reports/asgard/survey.md']);
  const bad = validateEvent({ kind: 'merged', title: 'x', attach: ['src/lib.rs'] }, { root });
  assert.equal(bad.ok, false);
  assert.equal(validateEvent({ kind: 'merged', title: 'x' }, { root }).event.attachments, undefined);
});

test('the post sends a multipart body: payload_json with the message and files[n] for each file', async () => {
  const root = checkout();
  const loaded = loadAttachments(['docs/notes.txt', '.claude/reports/asgard/data.json'], root);
  assert.equal(loaded.ok, true);
  const calls = [];
  const request = discordClient({
    token: 'fixture-token-for-mocked-fetch-only',
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return Response.json({ id: '100000000000000009', timestamp: '2026-01-01T00:00:00.000Z' });
    },
  });
  const body = { content: 'Survey attached', allowed_mentions: { parse: [], users: [], replied_user: false } };
  await request('/channels/100000000000000002/messages', undefined, { body, files: loaded.files });

  const [{ url, options }] = calls;
  assert.equal(url, 'https://discord.com/api/v10/channels/100000000000000002/messages');
  assert.equal(options.method, 'POST');
  assert.equal(options.headers['Content-Type'], undefined, 'fetch sets the multipart boundary itself');
  assert.ok(options.body instanceof FormData);
  assert.deepEqual(JSON.parse(options.body.get('payload_json')), body);
  const first = options.body.get('files[0]');
  assert.equal(first.name, 'notes.txt');
  assert.equal(await first.text(), 'plain fixture text for docs/notes.txt\n');
  assert.equal(options.body.get('files[1]').name, 'data.json');
  assert.equal(options.body.has('files[2]'), false);
});

test('a threaded follow-up keeps message_reference inside payload_json', async () => {
  const root = checkout();
  const { files } = loadAttachments(['docs/paper.pdf'], root);
  let sent;
  const request = discordClient({
    token: 'fixture-token-for-mocked-fetch-only',
    fetchImpl: async (_url, options) => {
      sent = options.body;
      return Response.json({ id: '100000000000000010', timestamp: '2026-01-01T00:00:00.000Z' });
    },
  });
  const reply = { message_id: '100000000000000001', channel_id: '100000000000000002', fail_if_not_exists: true };
  await request('/channels/100000000000000002/messages', undefined, { body: { content: 'Result', message_reference: reply }, files });
  assert.deepEqual(JSON.parse(sent.get('payload_json')).message_reference, reply);
});
