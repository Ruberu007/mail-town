import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/server.js';
import { Vault } from '../src/vault.js';
import { fakeGoogle, KEY_FILE } from './fake-google.js';
import { mkdir, rm, writeFile } from 'node:fs/promises';

const KEY = 'four quiet river stones';
/** A password store in memory. `broken` is a computer that has none. */
const fakeStore = () => ({ all: new Map(), broken: false, check() { if (this.broken) throw Object.assign(new Error('none'), { code: 'NO_KEYCHAIN', known: true }); }, async put(i, k) { this.check(); this.all.set(i, k); }, async get(i) { this.check(); if (!this.all.has(i)) throw Object.assign(new Error('none'), { code: 'NO_KEYCHAIN', known: true }); return this.all.get(i); }, async drop(i) { this.all.delete(i); } });
async function town(t) {
  const dir = await mkdtemp(join(tmpdir(), 'mt-')), g = fakeGoogle(), box = { files: { 'a.js': '1' }, now: 1.7e12 }, store = fakeStore(), downloads = join(dir, 'Downloads'); await mkdir(downloads);
  const app = await createApp({ dir, port: 0, fetch: g.fetch, vault: new Vault(join(dir, 'vault.json'), { cost: { N: 1024, r: 8, p: 1 } }), files: async () => ({ ...box.files }), now: () => box.now, keychain: store, downloads });
  const { port } = app.address(); t.after(() => app.close());
  const s = { dir, g, box, store, downloads, app, home: '', pass: '', account: 'one@gmail.com' };
  s.ask = (path, { method = 'GET', headers = {}, body } = {}) => new Promise((ok, no) => { const r = http.request({ host: '127.0.0.1', port, path, method, headers }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => ok({ status: res.statusCode, headers: res.headers, text: d, get json() { return JSON.parse(d); } })); }); r.on('error', no); r.end(body); });
  s.get = (p, h) => s.ask(p, { headers: { 'x-town-pass': s.pass, 'x-town-home': s.home, 'x-town-account': s.account, ...h } });
  s.post = (p, b, h) => s.ask(p, { method: 'POST', headers: { 'content-type': 'application/json', 'x-town-pass': s.pass, 'x-town-home': s.home, 'x-town-account': s.account, ...h }, body: JSON.stringify(b ?? {}) });
  s.signIn = async who => { g.next = who; const { url } = (await s.post('/api/accounts/add')).json; return s.ask('/auth/callback?code=c&state=' + new URL(url).searchParams.get('state')); };
  s.setUp = async () => { s.pass = (await s.post('/api/vault/create', { key: KEY })).json.pass; await s.post('/api/google-key', KEY_FILE); await s.signIn('one@gmail.com'); };
  s.comeHome = async o => { const r = await s.post('/api/home', { code: s.app.doorway(o).split('#open=')[1] }); s.home = r.json.home ?? ''; return r; };
  return s;
}
test('the whole way in: vault, Google key, two Gmails, switching', async t => {
  const s = await town(t); assert.equal((await s.get('/api/status')).json.gate, 'new'); await s.setUp(); assert.equal((await s.signIn('two@gmail.com')).headers.location, '/?signin=done');
  const st = (await s.get('/api/status')).json; assert.equal(st.current, 'two@gmail.com'); assert.equal(st.accounts.length, 2); assert.doesNotMatch(JSON.stringify(st), /shh|[ar]:one/);
  assert.equal((await s.get('/api/mail')).json.mails[0].subject, 'For one@gmail.com'); s.account = 'two@gmail.com'; assert.equal((await s.get('/api/mail')).json.mails[0].subject, 'For two@gmail.com');
  await s.post('/api/archive', { ids: ['m1'] }); assert.equal(s.g.moved[0][0], 'two@gmail.com');
  s.account = 'other@gmail.com'; assert.equal((await s.get('/api/mail')).status, 401);
  for (const f of (await readdir(s.dir)).filter(f => f !== 'Downloads')) assert.doesNotMatch(await readFile(join(s.dir, f), 'utf8'), /gmail\.com|shh-secret|r:one/);
});
test('without the pass there is no mail, no accounts and no changes', async t => {
  const s = await town(t); await s.setUp(); s.pass = 'guess';
  for (const p of ['/api/mail', '/api/prefs', '/api/spam', '/api/backlog', '/api/receipts']) assert.equal((await s.get(p)).status, 401, p);
  for (const p of ['/api/archive', '/api/accounts/add', '/api/accounts/remove', '/api/google-key', '/api/vault/lock', '/api/vault/trust']) assert.equal((await s.post(p, {})).status, 401, p);
  assert.deepEqual((await s.get('/api/status')).json, { gate: 'locked', home: false, auto: false, connected: false, canArchive: false });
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
test('the town makes its own key, opens by itself, and leaves the key out of its files', async t => {
  const s = await town(t); await s.comeHome({ once: true }); s.pass = (await s.post('/api/vault/create', { auto: true })).json.pass;
  const st = (await s.get('/api/status')).json; assert.equal(st.auto, true); assert.equal(st.lockAfter, 0);
  const [id, key] = [...s.store.all][0]; assert.match(key, /^[0-9a-f]{64}$/); const raw = await readFile(join(s.dir, 'vault.json'), 'utf8'); assert.ok(raw.includes(id) && !raw.includes(key));
  await s.post('/api/vault/lock'); s.pass = ''; assert.deepEqual((await s.get('/api/status')).json, { gate: 'locked', home: true, auto: true, connected: false, canArchive: false });
  s.pass = (await s.post('/api/vault/unlock', { auto: true })).json.pass; assert.equal((await s.get('/api/status')).json.gate, 'open');
});
test('only a browser that the program opened may use the computer’s key', async t => {
  const s = await town(t); assert.equal((await s.post('/api/vault/create', { auto: true })).json.code, 'NOT_HOME'); assert.equal(s.store.all.size, 0);
  const code = s.app.doorway({ once: true }).split('#open=')[1]; s.home = (await s.post('/api/home', { code })).json.home; assert.equal((await s.post('/api/home', { code })).json.code, 'NOT_HOME');
  const late = s.app.doorway({ once: true }).split('#open=')[1]; s.box.now += 121_000; assert.equal((await s.post('/api/home', { code: late })).json.code, 'NOT_HOME');
  await s.post('/api/vault/create', { auto: true }); for (const h of ['', 'guess']) { s.home = h; for (const [p, b] of [['/api/vault/unlock', { auto: true }], ['/api/vault/fresh', {}]]) assert.equal((await s.post(p, b)).json.code, 'NOT_HOME'); }
  for (const c of [undefined, 'x', '__proto__']) assert.equal((await s.post('/api/home', { code: c })).status, 403);
});
test('without a password store nothing is made, and a typed key still works', async t => {
  const s = await town(t); await s.comeHome(); s.store.broken = true; assert.equal((await s.post('/api/vault/create', { auto: true })).json.code, 'NO_KEYCHAIN'); assert.equal((await s.get('/api/status')).json.gate, 'new');
  assert.equal((await s.post('/api/vault/create', { key: KEY })).status, 200);
});
test('a lost key: the old vault is moved aside, never erased', async t => {
  const s = await town(t); await s.comeHome(); s.pass = (await s.post('/api/vault/create', { auto: true })).json.pass; assert.equal((await s.post('/api/vault/fresh')).status, 400);
  await s.post('/api/vault/lock'); s.store.all.clear(); assert.equal((await s.post('/api/vault/unlock', { auto: true })).json.code, 'NO_KEYCHAIN');
  await s.post('/api/vault/fresh'); assert.equal((await s.get('/api/status')).json.gate, 'new'); assert.equal((await readdir(s.dir)).filter(f => f.startsWith('vault-old-')).length, 1); assert.equal((await s.post('/api/vault/create', { auto: true })).status, 200);
});
test('from a typed key to the computer’s key and back, with nothing lost', async t => {
  const s = await town(t); await s.setUp(); await s.comeHome(); assert.equal((await s.post('/api/vault/key', { auto: true, old: 'not the key at all' })).json.code, 'WRONG_KEY'); assert.equal(s.store.all.size, 0);
  assert.equal((await s.post('/api/vault/key', { auto: true, old: KEY })).json.auto, true); await s.post('/api/vault/lock'); assert.equal((await s.post('/api/vault/unlock', { key: KEY })).json.code, 'WRONG_KEY');
  s.pass = (await s.post('/api/vault/unlock', { auto: true })).json.pass; assert.equal((await s.get('/api/mail')).status, 200);
  assert.equal((await s.post('/api/vault/key', { key: 'short' })).status, 400); assert.equal(s.store.all.size, 1); await s.post('/api/vault/key', { key: 'brand new typed key' }); assert.equal(s.store.all.size, 0);
  await s.post('/api/vault/lock'); s.pass = (await s.post('/api/vault/unlock', { key: 'brand new typed key' })).json.pass; assert.equal((await s.get('/api/mail')).status, 200);
});
test('Google’s file is picked up from Downloads, only while the page waits, and only a new one', async t => {
  const s = await town(t); s.box.now = Date.now(); await s.comeHome(); s.pass = (await s.post('/api/vault/create', { auto: true })).json.pass;
  const look = async () => (await s.post('/api/google-key/look')).json, put = (n, x) => writeFile(join(s.downloads, n), typeof x === 'string' ? x : JSON.stringify(x));
  await put('client_secret_old.json', KEY_FILE); assert.equal((await look()).stopped, true); s.box.now = Date.now() + 60_000; await s.post('/api/google-key/wait'); assert.deepEqual(await look(), { found: false });
  s.box.now = Date.now(); await s.post('/api/google-key/wait'); await rm(join(s.downloads, 'client_secret_old.json')); await put('notes.json', KEY_FILE); await put('client_secret_half.json', '{"inst'); assert.deepEqual(await look(), { found: false });
  await put('client_secret_1.apps.googleusercontent.com.json', KEY_FILE); assert.deepEqual(await look(), { found: true }); assert.equal((await s.get('/api/status')).json.ready, true); assert.equal((await look()).stopped, true);
  await s.post('/api/google-key/wait'); await rm(s.downloads, { recursive: true }); assert.equal((await look()).blocked, true);
  s.pass = ''; assert.equal((await s.post('/api/google-key/look')).status, 401);
});
