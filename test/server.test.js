import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/server.js';
import { Vault } from '../src/vault.js';
import { fakeGoogle, KEY_FILE } from './fake-google.js';

const KEY = 'four quiet river stones';
async function town(t) {
  const dir = await mkdtemp(join(tmpdir(), 'mt-')), g = fakeGoogle(), box = { files: { 'a.js': '1' }, now: 1.7e12 };
  const app = await createApp({ dir, port: 0, fetch: g.fetch, vault: new Vault(join(dir, 'vault.json'), { cost: { N: 1024, r: 8, p: 1 } }), files: async () => ({ ...box.files }), now: () => box.now });
  const { port } = app.address(); t.after(() => app.close());
  const s = { dir, g, box, pass: '', account: 'one@gmail.com' };
  s.ask = (path, { method = 'GET', headers = {}, body } = {}) => new Promise((ok, no) => { const r = http.request({ host: '127.0.0.1', port, path, method, headers }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => ok({ status: res.statusCode, headers: res.headers, text: d, get json() { return JSON.parse(d); } })); }); r.on('error', no); r.end(body); });
  s.get = (p, h) => s.ask(p, { headers: { 'x-town-pass': s.pass, 'x-town-account': s.account, ...h } });
  s.post = (p, b, h) => s.ask(p, { method: 'POST', headers: { 'content-type': 'application/json', 'x-town-pass': s.pass, 'x-town-account': s.account, ...h }, body: JSON.stringify(b ?? {}) });
  s.signIn = async who => { g.next = who; const { url } = (await s.post('/api/accounts/add')).json; return s.ask('/auth/callback?code=c&state=' + new URL(url).searchParams.get('state')); };
  s.setUp = async () => { s.pass = (await s.post('/api/vault/create', { key: KEY })).json.pass; await s.post('/api/google-key', KEY_FILE); await s.signIn('one@gmail.com'); };
  return s;
}
test('the whole way in: vault, Google key, two Gmails, switching', async t => {
  const s = await town(t); assert.equal((await s.get('/api/status')).json.gate, 'new'); await s.setUp(); assert.equal((await s.signIn('two@gmail.com')).headers.location, '/?signin=done');
  const st = (await s.get('/api/status')).json; assert.equal(st.current, 'two@gmail.com'); assert.equal(st.accounts.length, 2); assert.doesNotMatch(JSON.stringify(st), /shh|[ar]:one/);
  assert.equal((await s.get('/api/mail')).json.mails[0].subject, 'For one@gmail.com'); s.account = 'two@gmail.com'; assert.equal((await s.get('/api/mail')).json.mails[0].subject, 'For two@gmail.com');
  await s.post('/api/archive', { ids: ['m1'] }); assert.equal(s.g.moved[0][0], 'two@gmail.com');
  s.account = 'other@gmail.com'; assert.equal((await s.get('/api/mail')).status, 401);
  for (const f of await readdir(s.dir)) assert.doesNotMatch(await readFile(join(s.dir, f), 'utf8'), /gmail\.com|shh-secret|r:one/);
});
test('without the pass there is no mail, no accounts and no changes', async t => {
  const s = await town(t); await s.setUp(); s.pass = 'guess';
  for (const p of ['/api/mail', '/api/prefs', '/api/spam', '/api/backlog', '/api/receipts']) assert.equal((await s.get(p)).status, 401, p);
  for (const p of ['/api/archive', '/api/accounts/add', '/api/accounts/remove', '/api/google-key', '/api/vault/lock', '/api/vault/trust']) assert.equal((await s.post(p, {})).status, 401, p);
  assert.deepEqual((await s.get('/api/status')).json, { gate: 'locked', connected: false, canArchive: false });
});
test('other pages are stopped, even with the pass', async t => {
  const s = await town(t); await s.setUp();
  assert.equal((await s.get('/api/mail', { host: 'evil.com' })).status, 403); assert.equal((await s.get('/api/mail', { origin: 'https://evil.com' })).status, 403); assert.equal((await s.get('/api/mail', { origin: 'http://127.0.0.1:9999' })).status, 403);
  assert.equal((await s.get('/api/mail', { 'sec-fetch-site': 'same-site' })).status, 403); assert.equal((await s.post('/api/archive', { ids: ['a'] }, { 'content-type': 'text/plain' })).status, 403);
  const r = await s.ask('/'); assert.equal(r.headers['set-cookie'], undefined); const csp = r.headers['content-security-policy']; assert.match(csp, /default-src 'none'/); assert.match(csp, /connect-src 'self'/); assert.doesNotMatch(csp, /unsafe|https?:/); assert.equal(r.headers['access-control-allow-origin'], undefined);
});
test('locks by hand and by itself; quiet checks do not keep it open', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] }); const s = await town(t); await s.setUp();
  s.box.now += 50 * 6e4; await s.get('/api/mail', { 'x-town-quiet': '1' }); s.box.now += 20 * 6e4; t.mock.timers.tick(15_000); await new Promise(r => setTimeout(r, 30)); assert.equal((await s.get('/api/mail')).json.code, 'LOCKED');
  const old = s.pass; s.pass = (await s.post('/api/vault/unlock', { key: KEY })).json.pass; assert.equal((await s.get('/api/mail')).status, 200); await s.post('/api/vault/lock'); assert.equal((await s.get('/api/mail')).status, 401); s.pass = old; assert.equal((await s.get('/api/mail')).status, 401);
});
test('changed program files stop everything until they are confirmed', async t => {
  const s = await town(t); await s.setUp(); await s.post('/api/vault/lock'); s.box.files['a.js'] = '2'; s.pass = (await s.post('/api/vault/unlock', { key: KEY })).json.pass;
  const st = (await s.get('/api/status')).json; assert.equal(st.gate, 'changed'); assert.deepEqual(st.changed, ['a.js']); for (const p of ['/api/mail', '/api/prefs']) assert.equal((await s.get(p)).json.code, 'CHANGED'); assert.equal((await s.post('/api/accounts/add')).status, 409);
  await s.post('/api/vault/trust'); assert.equal((await s.get('/api/mail')).status, 200);
});
test('undo steps and choices live in the vault, one set per Gmail', async t => {
  const s = await town(t); await s.setUp(); await s.signIn('two@gmail.com'); await s.post('/api/prefs', { prefs: '{"a":1}' }); assert.equal((await s.get('/api/prefs')).json.prefs, '{"a":1}'); s.account = 'two@gmail.com'; assert.equal((await s.get('/api/prefs')).json.prefs, null);
  s.account = 'one@gmail.com'; const r = (await s.post('/api/accounts/remove', { email: 'one@gmail.com' })).json; assert.equal(r.revoked, true); assert.equal(r.current, 'two@gmail.com');
});
test('demo works without any key; bad input and private files are refused', async t => {
  const s = await town(t); const d = (await s.ask('/api/mail?demo=1')).json; assert.equal(new Set(d.mails.map(m => m.role)).size, 10); assert.doesNotMatch(JSON.stringify(d.mails.find(m => m.secret)), /\d{3} \d{3}/); assert.deepEqual((await s.ask('/api/spam?demo=1')).json.letters.map(m => m.verdict), ['genuine', 'genuine', 'unsure', 'scam', 'scam', 'scam']);
  for (const p of ['/data/vault.json', '/../data/vault.json', '/%2e%2e/data/vault.json', '/js/..%2f..%2fpackage.json', '/%ff']) assert.ok([400, 404].includes((await s.ask(p)).status), p);
  await s.setUp(); for (const b of [{}, { ids: [] }, { ids: ['../x'] }, { ids: 'a' }]) assert.equal((await s.post('/api/archive', b)).status, 400); assert.equal((await s.post('/api/vault/create', { key: KEY })).status, 400);
});
