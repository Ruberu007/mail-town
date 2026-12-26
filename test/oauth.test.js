import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, stat, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GoogleAuth } from '../src/oauth.js';

async function setup(reply = { access_token: 'A', refresh_token: 'R', expires_in: 3600, scope: 'https://www.googleapis.com/auth/gmail.readonly' }, status = 200) {
  const dir = await mkdtemp(join(tmpdir(), 'mt-'));
  await writeFile(join(dir, 'google-client.json'), JSON.stringify({ installed: { client_id: 'cid', client_secret: 'sec' } }));
  const bodies = []; const box = { reply, status };
  const auth = new GoogleAuth({ dir, redirectUri: 'http://127.0.0.1:4310/auth/callback', fetch: async (u, i) => { bodies.push(new URLSearchParams(i.body)); return new Response(JSON.stringify(box.reply), { status: box.status }); } });
  return { dir, auth, bodies, box };
}
test('asks for read-only first and modify only on request', async () => {
  const { auth } = await setup();
  const u = new URL(await auth.start(false));
  assert.equal(u.searchParams.get('scope'), 'https://www.googleapis.com/auth/gmail.readonly');
  assert.equal(u.searchParams.get('code_challenge_method'), 'S256');
  assert.match(new URL(await auth.start(true)).searchParams.get('scope'), /gmail\.modify$/);
});
test('rejects a callback it did not start, and a replay', async () => {
  const { auth } = await setup();
  await assert.rejects(auth.finish('code', 'forged'), /expired/);
  const state = new URL(await auth.start(false)).searchParams.get('state');
  await auth.finish('code', state);
  await assert.rejects(auth.finish('code', state), /expired/);
});
test('stores the sign-in privately and refreshes it', async () => {
  const { auth, dir, bodies, box } = await setup();
  await auth.finish('c', new URL(await auth.start(false)).searchParams.get('state'));
  assert.equal((await stat(join(dir, 'token.json'))).mode & 0o777, 0o600);
  assert.deepEqual(await auth.status(), { configured: true, connected: true, canArchive: false });
  auth.now = () => Date.now() + 4000e3;
  box.reply = { access_token: 'B', expires_in: 3600 };
  assert.equal(await auth.getToken(), 'B');
  assert.equal(bodies.at(-1).get('refresh_token'), 'R');
  assert.equal(JSON.parse(await readFile(join(dir, 'token.json'))).refresh_token, 'R');
});
test('an expired sign-in disconnects with a clear message', async () => {
  const { auth, box } = await setup();
  await auth.finish('c', new URL(await auth.start(false)).searchParams.get('state'));
  auth.now = () => Date.now() + 4000e3;
  box.status = 400; box.reply = { error: 'invalid_grant' };
  await assert.rejects(auth.getToken(), e => e.code === 'SIGNED_OUT');
  assert.equal((await auth.status()).connected, false);
});
