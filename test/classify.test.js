import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, maskCodes, cleanText } from '../shared/classify.js';

const cfg = { workDomains: ['acme.test'] };
const m = (email, subject, labels = [], extra = {}) => ({ from: { name: 'X', email }, subject, snippet: '', labels, unsubscribe: null, ...extra });
const role = (...a) => classify(m(...a), cfg).role;

test('each kind of sender gets its character', () => {
  assert.equal(role('writer@substack.com', 'My essay', ['CATEGORY_PROMOTIONS']), 'newspaper');
  assert.equal(role('noreply@medium.com', 'Daily digest'), 'newspaper');
  assert.equal(role('admin@mail.acme.test', 'New leave request'), 'courier');
  assert.equal(role('msc@phys.uni.ac.lk', 'Course fee'), 'owl');
  assert.equal(role('cards@somebank.com', 'Your statement'), 'banker');
  assert.equal(role('noreply@uber.com', 'Your Friday morning trip with Uber'), 'driver');
  assert.equal(role('receipts@mail.payhere.lk', 'Payment Receipt #1'), 'shopkeeper');
  assert.equal(role('invitations@linkedin.com', 'accepted your invitation'), 'gossip');
  assert.equal(role('news@shop.com', 'Save 50%', ['CATEGORY_PROMOTIONS']), 'hawker');
  assert.equal(role('mum@gmail.com', 'Dinner?', ['CATEGORY_PERSONAL']), 'friend');
  assert.equal(role('bank@somebank.com', 'You won', ['SPAM']), 'stranger');
});
test('promotions from a bank or Uber are hawkers and never urgent', () => {
  assert.deepEqual(classify(m('cards@somebank.com', 'Action required: step into style', ['CATEGORY_PROMOTIONS']), cfg), { role: 'hawker', urgent: false, secret: false });
  assert.equal(role('uber@uber.com', 'Santa is making the list'), 'hawker');
});
test('lookalike domains do not match', () => {
  assert.notEqual(role('a@notacme.test', 'hello'), 'courier');
  assert.notEqual(role('a@evilsubstack.com', 'hello'), 'newspaper');
});
test('urgent only for senders that can be urgent', () => {
  const u = (...a) => classify(m(...a), cfg).urgent;
  assert.equal(u('noreply@somebank.com', 'Reminder for overdue payment'), true);
  assert.equal(u('googleplay-noreply@google.com', 'Payment declined for App subscription'), true);
  assert.equal(u('w@substack.com', 'Your dreams are overdue'), false);
  assert.equal(classify({ ...m('noreply@somebank.com', 'Account Payment Reminder'), snippet: 'REMINDER FOR OVERDUE PAYMENT' }, cfg).urgent, true);
});
test('security codes are secret and masked', () => {
  for (const s of ['Your Link verification code: 275 918', '[GitHub] Sudo email verification code', 'Your one-time password', 'Your OTP is 1234'])
    assert.deepEqual(classify(m('n@service.com', s), cfg), { role: 'guard', urgent: false, secret: true }, s);
  assert.equal(maskCodes('code: 275 918'), 'code: ••••••');
  assert.equal(maskCodes('code: 67658936 valid 15 minutes'), 'code: •••••• valid 15 minutes');
  assert.equal(maskCodes('Use G-482913 or AB12-CD34'), 'Use G-•••••• or ••••••');
  assert.notEqual(role('w@substack.com', 'How to write clean verification code'), 'guard');
});
test('cleanText removes padding and entities', () => {
  assert.equal(cleanText('It&#39;s \u034f \u200c \ufeff here &amp; now'), "It's here & now");
});
test('learning, tech, bills, travel and health get their own buildings', () => {
  assert.equal(role('hello@duolingo.com', '23 minutes this week', ['CATEGORY_UPDATES']), 'learning');
  assert.equal(role('Coursera@m.learn.coursera.org', 'Save 50% and open up your next career', ['CATEGORY_PROMOTIONS']), 'hawker');
  assert.equal(role('notifications@email.lmstudio.ai', 'Introducing our iOS app', ['CATEGORY_PROMOTIONS']), 'tech');
  assert.equal(role('noreply@github.com', 'Sudo email verification code'), 'guard');
  assert.equal(role('ebill@dialog.lk', 'E-Bill for the month of Dec', ['CATEGORY_UPDATES']), 'bills');
  assert.equal(role('noreply@airline.example', 'Your boarding pass', ['CATEGORY_UPDATES']), 'travel');
  assert.equal(role('desk@citydental.example', 'Time for a check-up', ['CATEGORY_PERSONAL']), 'health');
  assert.equal(role('info@parts.example', 'Your order is now complete', ['CATEGORY_PERSONAL']), 'shopkeeper');
  assert.equal(role('ravi@parts.example', 'Lunch order?', ['CATEGORY_PERSONAL']), 'friend');
  assert.equal(role('mum@gmail.com', 'About your phone bill and the flight home', ['CATEGORY_PERSONAL']), 'friend');
});
