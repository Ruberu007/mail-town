import test from 'node:test';
import assert from 'node:assert/strict';
import { GoogleAuth } from '../src/oauth.js';
import { fakeGoogle, KEY_FILE } from './fake-google.js';

async function setup() { const g = fakeGoogle(), vault = { open: true, saves: 0, data: { accounts: {}, prefs: {}, undo: {}, client: null }, save: async () => { vault.saves++; } }, auth = new GoogleAuth({ vault, redirectUri: 'http://127.0.0.1:4310/auth/callback', fetch: g.fetch }); await auth.setClient(KEY_FILE); return { g, vault, auth }; }
const state = url => new URL(url).searchParams.get('state');
test('read-only first, with PKCE; archiving only on request', async () => {
  const { auth, vault } = await setup(); const u = new URL(auth.start());
  assert.equal(u.origin, 'https://accounts.google.com'); assert.match(u.searchParams.get('scope'), /readonly$/); assert.equal(u.searchParams.get('code_challenge_method'), 'S256'); assert.doesNotMatch(u.href, /shh/);
  vault.data.accounts['a@g.com'] = {}; assert.match(new URL(auth.start({ write: true, email: 'a@g.com' })).searchParams.get('scope'), /modify$/);
});
test('refuses forged and repeated callbacks', async () => {
  const { auth } = await setup(); await assert.rejects(auth.finish('c', 'forged'), /expired/);
  const s = state(auth.start()); await auth.finish('c', s); await assert.rejects(auth.finish('c', s), /expired/);
});
test('keeps several Gmails, refreshes each alone, and one ending does not touch the other', async () => {
  const { auth, g, vault } = await setup(); await auth.finish('c', state(auth.start())); g.next = 'two@gmail.com'; await auth.finish('c', state(auth.start()));
  assert.deepEqual(auth.accounts().map(a => a.email), ['one@gmail.com', 'two@gmail.com']); assert.equal(vault.data.current, 'two@gmail.com');
  auth.now = () => Date.now() + 4e6; g.dead.add('one@gmail.com');
  await assert.rejects(auth.getToken('one@gmail.com'), e => e.code === 'SIGNED_OUT'); assert.equal(await auth.getToken('two@gmail.com'), 'a:two@gmail.com');
});
test('removing a Gmail revokes it at Google and erases everything about it', async () => {
  const { auth, g, vault } = await setup(); await auth.finish('c', state(auth.start())); vault.data.prefs['one@gmail.com'] = 'x'; vault.data.undo['one@gmail.com'] = [1];
  assert.deepEqual(await auth.remove('one@gmail.com'), { revoked: true }); assert.deepEqual(g.revoked, ['r:one@gmail.com']); assert.doesNotMatch(JSON.stringify(vault.data), /one@gmail/);
});
test('only a real desktop key file is taken', async () => { const { auth } = await setup(); for (const f of [null, {}, { web: KEY_FILE.installed }, { installed: { client_id: 'evil.com', client_secret: 'x' } }]) await assert.rejects(auth.setClient(f), e => e.code === 'BAD_INPUT'); });
