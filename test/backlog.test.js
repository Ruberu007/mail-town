import test from 'node:test';
import assert from 'node:assert/strict';
import { Backlog, memoryStore } from '../src/backlog.js';
import { GmailClient } from '../src/gmail.js';
import { demoGmail } from '../src/demo-backlog.js';

const DAY = 86400e3, NOW = 1.8e12;
/** A pretend Gmail. `loose` makes from: match by ending, like a sloppy search. */
function fakeGmail(letters, { loose = false } = {}) {
  const box = new Map(letters.map(([id, email, age, x = {}]) => [id, { id, email, date: NOW - age * DAY, inbox: true, name: x.name ?? email.split('@')[0], role: x.role ?? 'hawker', subject: 's' + id }]));
  const g = { box, reads: 0, finds: 0, archived: [], fail: null,
    async findIds({ from, after = 0, before = Infinity }) { g.finds++; if (g.fail === 'find' && from) throw Object.assign(new Error('offline'), { code: 'OFFLINE' }); return [...box.values()].filter(m => m.inbox && m.date >= after && m.date < before && (!from || (loose ? m.email.endsWith(from) : m.email === from))).map(m => m.id); },
    async letter(id) { g.reads++; const m = box.get(id); return m && { id, from: { name: m.name, email: m.email }, role: m.role, subject: m.subject, snippet: '', date: m.date, unsubscribe: null }; },
    async archive(ids) { if (g.fail === 'archive' && g.archived.length) throw Object.assign(new Error('offline'), { code: 'OFFLINE' }); g.archived.push(ids.length); ids.forEach(i => { box.get(i).inbox = false; }); },
    async restore(ids) { ids.forEach(i => { box.get(i).inbox = true; }); } };
  return g;
}
const make = (g, store = memoryStore()) => new Backlog({ gmail: g, store, now: () => NOW });
const many = (n, email, age, x, p = email) => Array.from({ length: n }, (_, i) => [`${p}${i}`, email, age, x]);
const counts = b => Object.fromEntries(b.snapshot().crowds.map(c => [c.name, c.count]));

test('sorts every old letter with few reads, biggest crowd first', async () => {
  const g = fakeGmail([...many(900, 'ads@shop.com', 40), ...many(50, 'news@paper.com', 400), ...many(5, 'fresh@x.com', 2)]);
  const b = make(g); await b.scan();
  const s = b.snapshot();
  assert.deepEqual(s.crowds.map(c => [c.name, c.count]), [['ads', 900], ['news', 50]]);
  assert.equal(s.phase, 'done'); assert.equal(s.sorted, 950); assert.ok(g.reads < 12, String(g.reads));
});
test('same company with several addresses is one crowd; two people with one name are not', async () => {
  const b = make(fakeGmail([...many(3, 'a@mail.pin.com', 40, { name: 'Pin' }), ...many(3, 'b@news.pin.com', 40, { name: 'Pin' }), ...many(2, 'kas1@gmail.com', 40, { name: 'Kas', role: 'friend' }), ...many(2, 'kas2@gmail.com', 40, { name: 'Kas', role: 'friend' })]));
  await b.scan();
  assert.deepEqual(b.snapshot().crowds.map(c => c.count).sort(), [2, 2, 6]);
});
test('age choice archives only letters that old', async () => {
  const g = fakeGmail([...many(4, 'ads@s.com', 10, {}, 'n'), ...many(3, 'ads@s.com', 200, {}, 'm'), ...many(2, 'ads@s.com', 500, {}, 'o')]);
  const b = make(g); await b.scan(); const { key } = b.snapshot().crowds[0];
  assert.deepEqual((await b.open(key)).ages, [{ days: 7, count: 9 }, { days: 30, count: 5 }, { days: 180, count: 5 }, { days: 365, count: 2 }]);
  assert.equal((await b.archive(key, 180)).count, 5);
  assert.equal(b.snapshot().crowds[0].count, 4);
  assert.ok(g.box.get('n0').inbox && !g.box.get('m0').inbox);
});
test('an unopened crowd cannot be archived', async () => {
  const b = make(fakeGmail(many(4, 'ads@s.com', 10))); await b.scan();
  await assert.rejects(b.archive(b.snapshot().crowds[0].key, 7), /Open/);
});
test('letters from a look-alike address are moved out before anything is archived', async () => {
  const g = fakeGmail([...many(60, 'info@s.com', 40, { name: 'Shop' }), ...many(20, 'team-info@s.com', 40, { name: 'Team', role: 'courier' })], { loose: true });
  const b = new Backlog({ gmail: g, store: memoryStore(), now: () => NOW, random: () => 0 }); await b.scan();
  const shop = b.snapshot().crowds.find(c => c.name === 'Shop');
  assert.ok(shop.count > 60, 'the sloppy search mixed them');
  await b.open(shop.key);
  assert.deepEqual(counts(b), { Shop: 60, Team: 20 });
  await b.archive(shop.key, 7);
  assert.ok(g.box.get('team-info@s.com0').inbox);
});
test('letters found after opening are not archived without being shown', async () => {
  const g = fakeGmail(many(5, 'ads@s.com', 40)), b = make(g); await b.scan(); const { key } = b.snapshot().crowds[0]; await b.open(key);
  g.box.set('late', { ...g.box.get('ads@s.com0'), id: 'late' }); b.age.set('late', 30); b.move('late', key);
  assert.equal((await b.archive(key, 7)).count, 5); assert.ok(g.box.get('late').inbox);
});
test('bulk archive goes in lots of 1000, and undo brings all back even after a restart', async () => {
  const g = fakeGmail(many(2400, 'ads@s.com', 40)), store = memoryStore(), b = make(g, store); await b.scan();
  const { key } = b.snapshot().crowds[0]; await b.open(key); await b.archive(key, 7);
  assert.deepEqual(g.archived, [1000, 1000, 400]); assert.equal(b.snapshot().crowds.length, 0);
  const later = make(g, store);
  assert.equal(later.snapshot().canUndo, false); await later.ready;
  assert.equal(later.snapshot().canUndo, true);
  assert.equal((await later.undo()).count, 2400);
  assert.ok([...g.box.values()].every(m => m.inbox)); assert.equal(later.snapshot().canUndo, false);
});
test('connection lost midway: says how many moved, the rest still wait, undo works', async () => {
  const g = fakeGmail(many(2400, 'ads@s.com', 40)), b = make(g); await b.scan();
  const { key } = b.snapshot().crowds[0]; await b.open(key); g.fail = 'archive';
  await assert.rejects(b.archive(key, 7), /1,000 of 2,400/);
  assert.equal(b.snapshot().crowds[0].count, 1400);
  await b.undo(); assert.equal(b.snapshot().crowds[0].count, 2400);
});
test('a stopped sort keeps its crowds and can continue', async () => {
  const g = fakeGmail([...many(5, 'a@a.com', 40), ...many(5, 'b@b.com', 40)]), b = make(g); g.fail = 'find';
  await b.scan(); assert.equal(b.snapshot().phase, 'stopped'); assert.match(b.snapshot().error, /offline/);
  g.fail = null; await b.scan(); assert.equal(b.snapshot().phase, 'done'); assert.equal(b.snapshot().sorted, 10);
});
test('empty backlog, missing letters and odd addresses are fine', async () => {
  const e = make(fakeGmail([])); await e.scan(); assert.equal(e.snapshot().phase, 'done');
  const g = fakeGmail([['a', 'x y" OR in:sent', 40], ['b', '', 40], ['c', 'c@c.com', 40]]), letter = g.letter;
  g.letter = async id => (id === 'c' ? null : letter(id));
  const b = make(g); await b.scan(); assert.equal(b.snapshot().phase, 'done'); assert.equal(b.snapshot().left, 2);
});
test('Gmail search: right query, every page, never spam or starred', async () => {
  const urls = [];
  const c = new GmailClient({ getToken: async () => 't', wait: async () => {}, fetch: async u => { u = new URL(u); urls.push(u); return new Response(JSON.stringify(u.searchParams.get('pageToken') ? { messages: [{ id: 'b' }] } : { messages: [{ id: 'a' }], nextPageToken: 'n' })); } });
  assert.deepEqual(await c.findIds({ from: 'a@b.com', after: 5000, before: 9000 }), ['a', 'b']);
  assert.equal(urls[0].searchParams.get('q'), 'in:inbox -is:starred from:"a@b.com" after:5 before:9'); assert.equal(urls[0].searchParams.get('maxResults'), '500');
});
test('the demo backlog sorts itself', async () => {
  const b = new Backlog({ gmail: demoGmail({ delay: 0 }), store: memoryStore() }); await b.scan();
  const s = b.snapshot(); assert.equal(s.phase, 'done'); assert.ok(s.left > 5000 && s.crowds.length > 25);
});
