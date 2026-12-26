import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Vault } from '../src/vault.js';
import { Passes, changes, onlyGoogle } from '../src/guard.js';

const cost = { N: 1024, r: 8, p: 1 }, KEY = 'four quiet river stones';
const make = async (x = {}) => { const file = join(await mkdtemp(join(tmpdir(), 'v-')), 'vault.json'); return { file, v: new Vault(file, { cost, ...x }) }; };
test('nothing readable on disk, and only the right key opens it', async () => {
  const { file, v } = await make(); await v.create(KEY); v.data.accounts['me@gmail.com'] = { refresh: 'SECRET-TOKEN' }; await v.save(); await v.lock();
  const raw = await readFile(file, 'utf8'); for (const w of ['SECRET', 'me@gmail', KEY]) assert.ok(!raw.includes(w)); if (process.platform !== 'win32') assert.equal((await stat(file)).mode & 0o777, 0o600);
  assert.equal(v.data, null); await assert.rejects(v.unlock('wrong key entirely'), e => e.code === 'WRONG_KEY'); assert.equal(v.open, false);
  await v.unlock(KEY); assert.equal(v.data.accounts['me@gmail.com'].refresh, 'SECRET-TOKEN');
});
test('any change to the file is noticed', async () => {
  const { file, v } = await make(); await v.create(KEY); await v.lock(); const box = JSON.parse(await readFile(file));
  for (const [k, x] of [['data', 'AAAA' + box.data.slice(4)], ['iv', Buffer.alloc(12).toString('base64')], ['N', 2048], ['tag', Buffer.alloc(16).toString('base64')]]) { await writeFile(file, JSON.stringify({ ...box, [k]: x })); await assert.rejects(new Vault(file).unlock(KEY), e => e.code === 'WRONG_KEY', k); }
  await writeFile(file, '{broken'); await assert.rejects(new Vault(file).unlock(KEY), e => e.code === 'VAULT_DAMAGED');
});
test('every save uses a fresh nonce', async () => { const { file, v } = await make(); await v.create(KEY); const seen = new Set(); for (let i = 0; i < 5; i++) { await v.save(); seen.add(JSON.parse(await readFile(file)).iv); } assert.equal(seen.size, 5); });
test('guessing is slowed down, also when done all at once', async () => {
  let t = 0; const { v } = await make({ now: () => t }); await v.create(KEY); await v.lock();
  const all = await Promise.allSettled(Array.from({ length: 12 }, () => v.unlock('nope nope nope'))); assert.ok(all.filter(r => r.reason.code === 'WAIT').length >= 6);
  await assert.rejects(v.unlock(KEY), e => e.code === 'WAIT'); t = 1e9; await v.unlock(KEY); assert.equal(v.wrong, 0);
});
test('weak keys are refused, and changing the key locks out the old one', async () => {
  const { v } = await make(); await assert.rejects(v.create('short'), /10 characters/); await v.create(KEY); v.data.prefs.a = 'x'; await assert.rejects(v.rekey('not the old one', 'a brand new key'), e => e.code === 'WRONG_KEY');
  await v.rekey(KEY, 'a brand new key'); await v.lock(); await assert.rejects(v.unlock(KEY)); await v.unlock('a brand new key'); assert.equal(v.data.prefs.a, 'x');
});
test('the program can only reach two Google hosts', async () => {
  const seen = [], f = onlyGoogle(async (u, o) => { seen.push([String(u), o.redirect]); });
  await f('https://gmail.googleapis.com/x'); assert.deepEqual(seen, [['https://gmail.googleapis.com/x', 'error']]);
  for (const u of ['http://gmail.googleapis.com/', 'https://evil.com/', 'https://gmail.googleapis.com.evil.com/', 'https://gmail.googleapis.com@evil.com/', 'https://gmail.googleapis.com:8443/', 'file:///etc/passwd']) await assert.rejects(f(u), /Blocked/, u);
});
test('passes and file changes', () => { const p = new Passes(), a = p.issue(); assert.ok(p.ok(a)); for (const x of ['', undefined, a + 'x', 'nope']) assert.ok(!p.ok(x)); p.clear(); assert.ok(!p.ok(a)); assert.deepEqual(changes({ a: 1, b: 1 }, { a: 1, b: 2, c: 1 }), ['b', 'c']); });
