import test from 'node:test';
import assert from 'node:assert/strict';
import { groupVisitors, sumReceipts } from '../shared/visitors.js';

const m = (id, name, email, role, date, x = {}) => ({ id, threadId: id, from: { name, email }, subject: id, snippet: '', role, date, urgent: false, secret: false, ...x });

test('letters from one sender arrive with one character', () => {
  const v = groupVisitors([m('a', 'Pinterest', 'r@discover.pinterest.com', 'hawker', 1), m('b', 'Pinterest', 'r@inspire.pinterest.com', 'hawker', 3)]);
  assert.equal(v.length, 1);
  assert.deepEqual(v[0].mails.map(x => x.id), ['b', 'a']);
});
test('two writers on one platform stay separate', () => {
  assert.equal(groupVisitors([m('a', 'Ann', 'ann@substack.com', 'newspaper', 1), m('b', 'Bob', 'bob@substack.com', 'newspaper', 1)]).length, 2);
});
test('same name on another domain stays separate, including .ac.lk style', () => {
  assert.equal(groupVisitors([m('a', 'Office', 'x@one.ac.lk', 'owl', 1), m('b', 'Office', 'x@two.ac.lk', 'owl', 1)]).length, 2);
});
test('urgent first, then newest; kept letters do not queue', () => {
  const v = groupVisitors([m('new', 'N', 'n@n.com', 'friend', 9), m('urg', 'U', 'u@u.com', 'banker', 1, { urgent: true }), m('kept', 'K', 'k@k.com', 'friend', 8)], new Set(['kept']));
  assert.deepEqual(v.map(x => x.name), ['U', 'N']);
});
test('receipts: one total per trip, grouped by currency', () => {
  const r = (id, t, d, s) => ({ id, threadId: t, date: d, snippet: s });
  assert.deepEqual(sumReceipts([
    r('1', 't1', 1, 'Total LKR 600.00'), r('2', 't1', 2, 'Total LKR 665.05 Trip fare LKR 640.05'),
    r('3', 't2', 3, 'Total LKR 2,352.83'), r('4', 't3', 3, 'no price')]),
  { totals: { LKR: 3017.88 }, counted: 2, unread: 1 });
});
