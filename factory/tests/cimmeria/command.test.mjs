import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand, noticeBody, replyBody } from '../../cimmeria/command.mjs';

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

test('noticeBody pause strips the login to safe characters and never writes an @', () => {
  const body = noticeBody('pause', 'a`b@c');
  assert.ok(body.includes('`abc`'));
  assert.ok(!body.includes('@'));
  assert.ok(body.endsWith('<!-- cimmeria-factory:notice paused -->'));
});

test('noticeBody pause caps the login at 60 characters', () => {
  const body = noticeBody('pause', 'a'.repeat(100));
  assert.ok(body.includes('`' + 'a'.repeat(60) + '`'));
});

test('replyBody resume-refused says only a repository admin can resume and keeps the marker', () => {
  const body = replyBody('resume-refused');
  assert.ok(body.includes('Only a repository admin can resume the factory. FACTORY_PAUSED is unchanged.'));
  assert.ok(body.endsWith('<!-- cimmeria-factory:command-reply -->'));
  assert.ok(noticeBody('pause', 'x').includes('repository admin'));
});

test('noticeBody resume ends with the resumed marker', () => {
  assert.ok(noticeBody('resume', 'x').endsWith('notice resumed -->'));
});

test('replyBody ends every kind with the command-reply marker and throws on an unknown kind', () => {
  for (const kind of ['done', 'already', 'refused', 'unknown', 'manual']) {
    assert.ok(replyBody(kind, { value: 1, notices: 0 }).endsWith('<!-- cimmeria-factory:command-reply -->'), kind);
  }
  assert.throws(() => replyBody('nope'), /unknown reply kind nope/);
});
