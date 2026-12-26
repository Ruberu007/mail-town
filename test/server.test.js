import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/server.js';

const app = await createApp({ dir: await mkdtemp(join(tmpdir(), 'mt-')), port: 0 });
const { port } = app.address();
test.after(() => app.close());
const ask = (path, { method = 'GET', headers = {}, body } = {}) => new Promise((ok, no) => {
  const r = http.request({ host: '127.0.0.1', port, path, method, headers }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => ok({ status: res.statusCode, headers: res.headers, text: d })); });
  r.on('error', no); r.end(body);
});

test('demo mail arrives without an account', async () => {
  const r = await ask('/api/mail?days=1&demo=1'); const d = JSON.parse(r.text);
  assert.equal(r.status, 200); assert.equal(d.demo, true);
  assert.equal(new Set(d.mails.map(m => m.role)).size, 10);
  const spam = JSON.parse((await ask('/api/spam?demo=1')).text).letters;
  assert.deepEqual(spam.map(m => m.verdict), ['genuine', 'genuine', 'unsure', 'scam', 'scam', 'scam']);
});
test('demo codes are masked until asked for', async () => {
  const { mails } = JSON.parse((await ask('/api/mail?demo=1')).text);
  const g = mails.find(m => m.secret);
  assert.doesNotMatch(g.subject + g.snippet, /\d{4}/);
  assert.match(JSON.parse((await ask(`/api/reveal?demo=1&id=${g.id}`)).text).text, /\d{3}/);
});
test('refuses other hosts and cross-site writes', async () => {
  assert.equal((await ask('/api/mail?demo=1', { headers: { host: 'evil.com' } })).status, 403);
  assert.equal((await ask('/api/archive', { method: 'POST', headers: { origin: 'https://evil.com', 'x-mail-town': '1' }, body: '{"ids":["a"]}' })).status, 403);
  assert.equal((await ask('/api/archive', { method: 'POST', body: '{"ids":["a"]}' })).status, 403);
});
test('archive without an account says to sign in', async () => {
  const r = await ask('/api/archive', { method: 'POST', headers: { 'x-mail-town': '1' }, body: '{"ids":["abc"]}' });
  assert.equal(r.status, 401); assert.equal(JSON.parse(r.text).code, 'SIGNED_OUT');
  assert.equal((await ask('/api/spam')).status, 401);
  assert.equal((await ask('/api/rescue', { method: 'POST', body: '{"ids":["a"]}' })).status, 403);
});
test('bad input is a 400, not a crash', async () => {
  for (const body of ['nope', '{}', '{"ids":[]}', '{"ids":["../x"]}', 'null'])
    assert.equal((await ask('/api/archive', { method: 'POST', headers: { 'x-mail-town': '1' }, body })).status, 400, body);
});
test('private files are not served', async () => {
  for (const p of ['/data/token.json', '/../data/token.json', '/%2e%2e/data/token.json', '/js/..%2f..%2fpackage.json', '/shared/../package.json', '/%ff'])
    assert.ok([400, 404].includes((await ask(p)).status), p);
  assert.equal((await ask('/vendor/three.module.js')).status, 200);
});
test('backlog: demo sorts and clears; real one reports being signed out', async () => {
  const post = (path, body) => ask(path, { method: 'POST', headers: { 'x-mail-town': '1' }, body: JSON.stringify(body) });
  await post('/api/backlog/scan?demo=1', {});
  let s; do { await new Promise(r => setTimeout(r, 200)); s = JSON.parse((await ask('/api/backlog?demo=1')).text); } while (s.phase !== 'done');
  const key = s.crowds[0].key;
  assert.equal((await post('/api/backlog/archive?demo=1', { key, days: 7 })).status, 400);
  const c = JSON.parse((await ask('/api/backlog/crowd?demo=1&key=' + encodeURIComponent(key))).text);
  assert.equal(JSON.parse((await post('/api/backlog/archive?demo=1', { key, days: 7 })).text).count, c.count);
  assert.equal(JSON.parse((await post('/api/backlog/undo?demo=1', {})).text).count, c.count);
  await post('/api/backlog/scan', {}); await new Promise(r => setTimeout(r, 100));
  s = JSON.parse((await ask('/api/backlog')).text); assert.equal(s.phase, 'stopped'); assert.match(s.error, /sign-in has ended/);
  assert.equal((await ask('/api/backlog/archive', { method: 'POST', body: '{}' })).status, 403);
});
