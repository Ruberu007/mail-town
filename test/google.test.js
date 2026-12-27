import test from 'node:test';
import assert from 'node:assert/strict';
import { Google } from '../web/google.js';
import { fakeGoogle } from './fake-google.js';

const make = () => { const g = fakeGoogle(), box = { now: 1e12 }, seen = []; const google = new Google({ clientId: 'abc.apps.googleusercontent.com', redirect: 'https://town.test/signin.html', now: () => box.now, fetch: async (u, o) => { seen.push([u, o]); return g.fetch(u, o); } }); return { g, box, seen, google }; };
const answer = (url, who, more = {}) => new URLSearchParams({ state: new URL(url).searchParams.get('state'), access_token: 'a:' + who, expires_in: '3600', scope: 'https://www.googleapis.com/auth/gmail.readonly', ...more }).toString();

test('asks for reading only, on Google’s own page', () => { const u = new URL(make().google.begin()); assert.equal(u.origin, 'https://accounts.google.com'); assert.equal(u.searchParams.get('response_type'), 'token'); assert.match(u.searchParams.get('scope'), /readonly$/); assert.equal(u.searchParams.get('prompt'), 'select_account'); assert.ok(u.searchParams.get('state').length > 40); });
test('two Gmails are kept apart, and each ends after its own hour', async () => {
  const { google, box } = make(); await google.finish(answer(google.begin(), 'one@gmail.com')); box.now += 40 * 6e4;
  await google.finish(answer(google.begin({ email: 'two@gmail.com', write: true }), 'two@gmail.com', { scope: 'https://www.googleapis.com/auth/gmail.modify' }));
  assert.equal(google.canArchive('one@gmail.com'), false); assert.equal(google.canArchive('two@gmail.com'), true);
  assert.equal((await google.client('one@gmail.com').listDaily(1)).mails[0].subject, 'For one@gmail.com'); assert.equal((await google.client('two@gmail.com').listDaily(1)).mails[0].subject, 'For two@gmail.com');
  box.now += 30 * 6e4; await assert.rejects(google.client('one@gmail.com').account(), e => e.code === 'SIGNED_OUT'); assert.equal(await google.client('two@gmail.com').account(), 'two@gmail.com');
});
test('forged, repeated, old and empty answers are refused', async () => {
  const { google, box } = make(); await assert.rejects(google.finish('state=x&access_token=evil'), /expired/);
  const a = answer(google.begin(), 'one@gmail.com'); await google.finish(a); await assert.rejects(google.finish(a), /expired/);
  const b = answer(google.begin(), 'one@gmail.com'); box.now += 11 * 6e4; await assert.rejects(google.finish(b), /expired/);
  await assert.rejects(google.finish(answer(google.begin(), 'one@gmail.com', { scope: 'openid' })), e => e.code === 'NO_SCOPE'); await assert.rejects(google.finish(answer(google.begin(), 'x', { error: 'access_denied' })), /cancelled/);
});
test('the page can only reach two Google hosts, without cookies', async () => {
  const { google, seen } = make(); for (const u of ['https://evil.com/', 'http://gmail.googleapis.com/', 'https://gmail.googleapis.com.evil.com/', 'https://gmail.googleapis.com@evil.com/', 'https://www.googleapis.com/']) await assert.rejects(google.fetch(u), /Blocked/);
  assert.equal(seen.length, 0); await google.finish(answer(google.begin(), 'one@gmail.com')); assert.equal(seen[0][1].credentials, 'omit'); assert.equal(seen[0][1].referrerPolicy, 'no-referrer');
});
test('removing takes the permission back and forgets the access', async () => { const { google, g } = make(); await google.finish(answer(google.begin(), 'one@gmail.com')); assert.equal(await google.revoke('one@gmail.com'), true); assert.deepEqual(g.revoked, ['a:one@gmail.com']); assert.equal(google.left('one@gmail.com'), 0); });
