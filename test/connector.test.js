import test from 'node:test';
import assert from 'node:assert/strict';
import { ConnectorGmail, answerIn } from '../src/connector.js';
import { PagedBacklog } from '../src/backlog-paged.js';
import { memoryStore } from '../src/backlog.js';

const NOW = 1.8e12, DAY = 86400e3;
const thread = (id, email, subject, x = {}) => ({ id, viewUrl: 'https://mail.google.com/mail/?authuser=me@g.com#all/' + id, messages: [{ sender: email, addressDisplayNames: [{ displayName: 'Name ' + email, emailAddress: email }], subject, snippet: 'it&#39;s', internalDate: String(NOW - 40 * DAY), labelIds: ['INBOX'], ...x }] });
function fake(answer) {
  const calls = [];
  const mcp = { callTool: async (server, tool, input) => { calls.push([tool, input]); const r = answer(tool, input, calls.length); if (r instanceof Error) throw r; return { payload: r ?? {} }; } };
  return { calls, gmail: new ConnectorGmail({ mcp, now: () => NOW, wait: async () => {} }) };
}
const err = (code, x = {}) => Object.assign(new Error('raw detail'), { code, ...x });

test('reads conversations, the account, and hides codes', async () => {
  const mine = { ...thread('t2', 'ann@x.test', 'Lunch?'), messages: [{ sender: 'me@g.com', subject: 'Re', internalDate: String(NOW), labelIds: ['SENT'] }, thread('t2', 'ann@x.test', 'Lunch?').messages[0]] };
  const { gmail } = fake(() => ({ threads: [thread('t1', 'no-reply@site.test', 'Your verification code: 275 918'), mine, { id: 'empty' }] }));
  const got = await gmail.listDaily(1);
  assert.equal(got.account, 'me@g.com'); assert.equal(got.mails.length, 2);
  assert.doesNotMatch(got.mails[0].subject, /275/); assert.match(gmail.reveal('t1'), /275 918/);
  assert.equal(got.mails[1].from.email, 'ann@x.test'); assert.equal(got.mails[1].from.name, 'Name ann@x.test'); assert.equal(got.mails[1].snippet, "it's");
});
test('links only ever go to Gmail', async () => {
  const { gmail } = fake(() => ({ threads: [{ ...thread('t', 'a@b.test', 'x'), viewUrl: 'javascript:alert(1)' }] }));
  assert.equal((await gmail.listDaily(1)).mails[0].gmailUrl, null);
});
test('archive and undo touch only the inbox label, once per letter', async () => {
  const { gmail, calls } = fake(() => ({}));
  await gmail.archive(['a', 'b']); await gmail.restore(['a']);
  assert.deepEqual(calls, [['unlabel_thread', { threadId: 'a', labelIds: ['INBOX'] }], ['unlabel_thread', { threadId: 'b', labelIds: ['INBOX'] }], ['label_thread', { threadId: 'a', labelIds: ['INBOX'] }]]);
});
test('a read is retried once when allowed, a write never', async () => {
  const r = fake((t, i, n) => (n === 1 ? err('server_unavailable', { retryable: true }) : { threads: [] })); await r.gmail.listDaily(1); assert.equal(r.calls.length, 2);
  const w = fake(() => err('server_unavailable', { retryable: true })); await assert.rejects(w.gmail.archive(['a']), /did not answer/); assert.equal(w.calls.length, 1);
});
test('each problem says what to do, never the raw detail', async () => {
  for (const [code, say] of [['server_not_connected', /Connectors/], ['needs_reauth', /reconnect/], ['approval_required', /Allow/], ['something_new', /Try again/]]) await assert.rejects(fake(() => err(code)).gmail.listDaily(1), e => say.test(e.message) && !/raw/.test(e.message));
});
test('the paged backlog stops, carries on, clears by age and undoes', async () => {
  const all = Array.from({ length: 130 }, (_, i) => thread('t' + i, i % 3 ? 'ads@shop.test' : 'news@paper.test', 's', { internalDate: String(NOW - (i < 60 ? 10 : 400) * DAY) }));
  const moved = new Set();
  const { gmail } = fake((tool, i) => { if (tool === 'unlabel_thread') return void moved.add(i.threadId); if (tool === 'label_thread') return void moved.delete(i.threadId); const at = Number(i.pageToken ?? 0), to = at + i.pageSize; return { threads: all.slice(at, to), nextPageToken: to < all.length ? String(to) : undefined }; });
  const b = new PagedBacklog({ gmail: { page: t => gmail.page(t), archive: i => gmail.archive(i), restore: i => gmail.restore(i) }, store: memoryStore(), now: () => NOW, chunk: 100 });
  await b.scan(); assert.equal(b.snapshot().phase, 'paused'); assert.equal(b.snapshot().total, 100);
  await b.scan(); assert.equal(b.snapshot().phase, 'done'); assert.deepEqual(b.snapshot().crowds.map(c => c.count), [86, 44]);
  const { key } = b.snapshot().crowds[0], open = await b.open(key), old = open.ages.find(a => a.days === 365).count;
  assert.equal((await b.archive(key, 365)).count, old); assert.equal(moved.size, old);
  await b.undo(); assert.equal(moved.size, 0); assert.equal(b.snapshot().crowds[0].count, 86);
});
test('finds the answer in any form, and never mistakes a strange one for an empty inbox', () => {
  const a = { threads: [{ id: '1' }] }, text = JSON.stringify(a);
  for (const r of [{ payload: a }, { payload: text }, { structuredContent: a }, { payload: 'A notice', content: [{ type: 'text', text: 'A notice' }, { type: 'text', text }] }, { content: [{ type: 'text', text: 'Note: ' + text }] }, { payload: { result: a } }]) assert.equal(answerIn(r).threads.length, 1);
  assert.deepEqual(answerIn({ payload: {} }), {});
  assert.throws(() => answerIn({ payload: { hello: 1 } }), e => e.code === 'SHAPE' && /hello/.test(e.detail));
  assert.throws(() => answerIn({ payload: 'sorry' }), /does not understand/); assert.throws(() => answerIn(undefined), /does not understand/);
});
test('an answer that is too large is asked for in smaller parts', async () => {
  const { gmail, calls } = fake((t, i) => (i.pageSize > 10 ? err('response_too_large') : { threads: [thread('a', 'a@b.test', 'x')] }));
  assert.equal((await gmail.listDaily(1)).mails.length, 1); assert.deepEqual(calls.map(c => c[1].pageSize), [25, 12, 6]);
});
test('knows which mailbox a letter came to', async () => {
  const { gmail } = fake(() => ({ threads: [thread('a', 'x@y.test', 's', { toRecipients: ['Me@G.com'] }), thread('b', 'x@y.test', 's', { toRecipients: ['me@work.test'] }), thread('c', 'x@y.test', 's', { toRecipients: ['me@work.test', 'you@work.test'] }), thread('d', 'x@y.test', 's', { toRecipients: ['undisclosed-recipients:;'] })] }));
  assert.deepEqual((await gmail.listDaily(1)).mails.map(m => m.box), ['me@g.com', 'me@work.test', null, null]);
});
