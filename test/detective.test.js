import test from 'node:test';
import assert from 'node:assert/strict';
import { investigate, senderCheck } from '../shared/detective.js';
import { GmailClient } from '../src/gmail.js';

const letter = (name, email, subject = 'Hello', snippet = '') => ({ from: { name, email }, subject, snippet });
const v = (l, f) => investigate(l, { check: 'verified', ...f }).verdict;

test('genuine needs a verified address and a history', () => {
  assert.equal(v(letter('Ann', 'ann@x.com'), { wrote: true }), 'genuine');
  assert.equal(v(letter('News', 'n@x.com'), { received: 5 }), 'genuine');
  assert.equal(v(letter('Ann', 'ann@x.com'), {}), 'unsure');
  assert.equal(v(letter('Ann', 'ann@x.com'), { wrote: true, check: 'unknown' }), 'unsure');
  assert.equal(v(letter('Ann', 'ann@x.com'), { wrote: true, check: 'forged' }), 'scam');
});
test('borrowed names are kept out, whatever the history', () => {
  for (const [n, e] of [['PayPal Service', 'help@paypal.com.secure-login.io'], ['Harbour Bank', 'x@gmail.com'], ['ceo@firm.com', 'boss@evil.net'], ['PayРal', 'a@b.com'], ['Shop', 'a@xn--pypal-4ve.com']])
    assert.equal(v(letter(n, e), { wrote: true, received: 9 }), 'scam', n);
  assert.equal(v(letter('PayPal', 'service@intl.paypal.com'), { received: 4 }), 'genuine');
});
test('a fake never gets a reassuring tick', () => {
  const r = investigate(letter('PayPal', 'a@pay-login.io'), { check: 'verified' });
  assert.ok(!r.clues.some(c => c.sign === 'good'));
});
test('a known friend with scam words is only unsure; a stranger with two odd signs is out', () => {
  const l = letter('Ann', 'ann@x.com', 'Please buy gift cards');
  assert.equal(v(l, { wrote: true }), 'unsure');
  assert.equal(v(l, { replyTo: 'z@other.org' }), 'scam');
});
test('only Gmail’s own check counts', () => {
  const g = 'mx.google.com; dkim=pass header.i=@x.com header.s=a; spf=pass smtp.mailfrom=x.com; dmarc=pass (p=NONE) header.from=x.com';
  assert.equal(senderCheck([g], 'x.com'), 'verified');
  assert.equal(senderCheck(['evil.net; dmarc=pass header.from=x.com'], 'x.com'), 'unknown');
  assert.equal(senderCheck(['mx.google.com; dmarc=fail', g], 'x.com'), 'forged');
  assert.equal(senderCheck(['mx.google.com; dkim=pass header.i=@mailer.net'], 'x.com'), 'unknown');
  assert.equal(senderCheck(['mx.google.com; dkim=pass header.i=@mail.x.com'], 'x.com'), 'verified');
  assert.equal(senderCheck([], 'x.com'), 'unknown');
});
test('Gmail: looks in spam, checks history exactly, never offers unsubscribe, rescues and returns', async () => {
  const calls = [];
  const msg = (id, from, extra = []) => ({ id, threadId: id, labelIds: ['SPAM'], internalDate: '1', snippet: '', payload: { headers: [{ name: 'Authentication-Results', value: 'mx.google.com; dmarc=pass' }, { name: 'From', value: from }, { name: 'Subject', value: 'Lunch' }, { name: 'List-Unsubscribe', value: '<https://x.com/u>' }, ...extra] } });
  const box = { s1: msg('s1', 'Ann <ann@works.test>'), s2: msg('s2', 'Ann <ann@evil.test>'), sent: msg('sent', 'me@g.com', [{ name: 'To', value: 'Ann <Ann@works.test>' }]), other: msg('other', 'me@g.com', [{ name: 'To', value: 'joann@evil.test' }]) };
  const fetch = async (u, i = {}) => {
    u = new URL(u); const path = u.pathname.split('/users/me')[1], q = u.searchParams.get('q');
    if (i.method === 'POST') { calls.push(JSON.parse(i.body)); return new Response(null, { status: 204 }); }
    if (path === '/profile') return Response.json({ emailAddress: 'me@g.com' });
    if (path !== '/messages') return Response.json(box[path.split('/').pop()]);
    if (q.startsWith('in:spam')) return Response.json({ messages: [{ id: 's1' }, { id: 's2' }] });
    if (q === 'in:sent to:"ann@works.test"') return Response.json({ messages: [{ id: 'sent' }] });
    if (q === 'in:sent to:"ann@evil.test"') return Response.json({ messages: [{ id: 'other' }] });
    return Response.json({});
  };
  const c = new GmailClient({ getToken: async () => 't', fetch, wait: async () => {} });
  const { letters } = await c.spam();
  assert.deepEqual(letters.map(l => [l.id, l.role, l.verdict, l.guise.role, l.unsubscribe]), [['s1', 'stranger', 'genuine', 'friend', null], ['s2', 'stranger', 'unsure', 'friend', null]]);
  assert.match(letters[0].gmailUrl, /#spam\/s1$/);
  await c.rescue(['s1']); await c.returnToSpam(['s1']);
  assert.deepEqual(calls, [{ ids: ['s1'], removeLabelIds: ['SPAM'], addLabelIds: ['INBOX'] }, { ids: ['s1'], removeLabelIds: ['INBOX'], addLabelIds: ['SPAM'] }]);
});
