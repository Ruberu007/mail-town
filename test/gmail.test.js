import test from 'node:test';
import assert from 'node:assert/strict';
import { toMail, GmailClient, parseFrom, unsubscribeLink } from '../src/gmail.js';

const msg = (id, h = {}, labelIds = ['INBOX', 'UNREAD']) => ({ id, threadId: 't' + id, labelIds, internalDate: '5', snippet: 'It&#39;s', payload: { headers: Object.entries({ From: '"Doe, Ann" <ann@x.com>', Subject: 'Hi', ...h }).map(([name, value]) => ({ name, value })) } });

test('reads headers whatever their case, and missing ones', () => {
  assert.deepEqual(parseFrom('"Doe, Ann" <ann@x.com>'), { name: 'Doe, Ann', email: 'ann@x.com' });
  assert.deepEqual(parseFrom('ann@x.com'), { name: '', email: 'ann@x.com' });
  const m = toMail({ id: '1', threadId: 't', payload: { headers: [] } }, 'me@g.com');
  assert.equal(m.subject, '(no subject)');
  assert.equal(m.date, 0);
});
test('unsubscribe offers https pages only', () => {
  assert.equal(unsubscribeLink('<mailto:a@b.c>, <https://x.com/u?1>'), 'https://x.com/u?1');
  assert.equal(unsubscribeLink('<mailto:a@b.c>'), null);
  assert.equal(unsubscribeLink('<javascript:alert(1)>, <http://x.com>'), null);
});
test('spam never offers unsubscribe, and codes are masked at the source', () => {
  assert.equal(toMail(msg('1', { 'List-Unsubscribe': '<https://x.com/u>' }, ['SPAM']), 'm').unsubscribe, null);
  const code = toMail(msg('2', { Subject: 'Your verification code: 275 918' }), 'm');
  assert.equal(code.subject, 'Your verification code: ••••••');
});

function fake(routes) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method || 'GET', body: init.body && JSON.parse(init.body) });
    const [status, body] = routes(new URL(url), init) ?? [404, {}];
    return new Response(status === 204 ? null : JSON.stringify(body), { status });
  };
  return { calls, client: new GmailClient({ getToken: async () => 'tok', fetch, wait: async () => {} }) };
}
const base = u => u.pathname.split('/users/me')[1];

test('lists daily mail and says when there is more', async () => {
  const { client } = fake(u => base(u) === '/profile' ? [200, { emailAddress: 'me@g.com' }] : base(u) === '/messages' ? [200, { messages: [{ id: 'a' }, { id: 'b' }], nextPageToken: 'x' }] : [200, msg(base(u).split('/').pop())]);
  const r = await client.listDaily(1);
  assert.equal(r.more, true);
  assert.deepEqual(r.mails.map(m => m.id), ['a', 'b']);
  assert.match(r.mails[0].gmailUrl, /authuser=me%40g\.com#all\/ta$/);
});
test('an empty inbox is an empty list', async () => {
  const { client } = fake(u => base(u) === '/profile' ? [200, { emailAddress: 'm' }] : [200, {}]);
  assert.deepEqual((await client.listDaily(1)).mails, []);
});
test('a letter deleted between listing and reading is skipped', async () => {
  const { client } = fake(u => base(u) === '/profile' ? [200, { emailAddress: 'm' }] : base(u) === '/messages' ? [200, { messages: [{ id: 'a' }, { id: 'gone' }] }] : base(u).endsWith('gone') ? [404, {}] : [200, msg('a')]);
  assert.deepEqual((await client.listDaily(1)).mails.map(m => m.id), ['a']);
});
test('rate limits are retried', async () => {
  let n = 0;
  const { client } = fake(u => n++ ? [200, { emailAddress: 'm' }] : [429, {}]);
  assert.equal(await client.account(), 'm');
});
test('archive and restore only move the INBOX label', async () => {
  const { client, calls } = fake(() => [204]);
  await client.archive(['a']); await client.restore(['a']);
  assert.deepEqual(calls.map(c => [base(new URL(c.url)), c.body]), [['/messages/batchModify', { ids: ['a'], removeLabelIds: ['INBOX'] }], ['/messages/batchModify', { ids: ['a'], addLabelIds: ['INBOX'] }]]);
});
