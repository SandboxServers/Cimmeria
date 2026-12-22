import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand, replyBody } from '../../cimmeria/command.mjs';

test('parseCommand reads pause and resume, ignoring case and later lines', () => {
  assert.deepEqual(parseCommand('/factory pause'), { verb: 'pause' });
  assert.deepEqual(parseCommand('/FACTORY Resume  \nmore'), { verb: 'resume' });
});

test('parseCommand keeps an unknown verb as text and rejects other first words', () => {
  assert.deepEqual(parseCommand('/factory status'), { verb: null, text: '/factory status' });
  assert.equal(parseCommand('please /factory pause'), null);
  assert.equal(parseCommand('/factoryx pause'), null);
  assert.equal(parseCommand(''), null);
  assert.deepEqual(parseCommand('/factory pausex'), { verb: null, text: '/factory pausex' });
  assert.deepEqual(parseCommand('/factory pause now'), { verb: null, text: '/factory pause now' });
  assert.deepEqual(parseCommand('  /factory pause'), { verb: 'pause' });
});

test('parseCommand reads a CRLF body and caps the unknown text at 80 characters', () => {
  assert.deepEqual(parseCommand('/factory resume\r\nnext'), { verb: 'resume' });
  const long = '/factory ' + 'x'.repeat(200);
  assert.equal(parseCommand(long).text.length, 80);
});

test('replyBody resume-refused says only a repository admin can resume and keeps the marker', () => {
  const body = replyBody('resume-refused');
  assert.ok(body.includes('Only a repository admin can resume the factory. FACTORY_PAUSED is unchanged.'));
  assert.ok(body.endsWith('<!-- cimmeria-factory:command-reply -->'));
});

test('replyBody ends every kind with the command-reply marker and throws on an unknown kind', () => {
  for (const kind of ['done', 'already', 'refused', 'unknown', 'manual']) {
    assert.ok(replyBody(kind, { value: 1 }).endsWith('<!-- cimmeria-factory:command-reply -->'), kind);
  }
  assert.throws(() => replyBody('nope'), /unknown reply kind nope/);
});

test('replyBody done is one reply with no count of notices', () => {
  // Guard: a revert brings back "Posted 0 notice(s)".
  assert.equal(replyBody('done', { value: 1 }), 'Done: FACTORY_PAUSED is now 1.\n<!-- cimmeria-factory:command-reply -->');
});
