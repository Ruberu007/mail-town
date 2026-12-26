import test from 'node:test';
import assert from 'node:assert/strict';
import { TownState } from '../public/js/state.js';

const m = (id, name = id) => ({ id, threadId: id, from: { name, email: name + '@x.com' }, role: 'friend', date: 1, subject: '', snippet: '', urgent: false });
function make(over = {}) {
  const calls = [], store = new Map();
  const api = { mail: async () => ({ account: 'me', more: false, mails: [m('a'), m('b')] }), archive: async i => { calls.push(['archive', i]); }, restore: async i => { calls.push(['restore', i]); }, ...over };
  const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  return { s: new TownState({ api, storage }), calls, storage, api };
}
const ids = s => s.visitors.map(v => v.key.split('|')[2]).sort();

test('archive removes at once and undo brings it back', async () => {
  const { s, calls } = make(); await s.load();
  const p = s.archive(['a']);
  assert.deepEqual(ids(s), ['b']); assert.equal(s.cleared, 1);
  await p; await s.undo();
  assert.deepEqual(ids(s), ['a', 'b']); assert.equal(s.cleared, 0);
  assert.deepEqual(calls, [['archive', ['a']], ['restore', ['a']]]);
});
test('a failed archive puts the letter back and leaves nothing to undo', async () => {
  const { s } = make({ archive: async () => { throw new Error('offline'); } }); await s.load();
  await assert.rejects(s.archive(['a']), /offline/);
  assert.deepEqual(ids(s), ['a', 'b']); assert.equal(s.cleared, 0); assert.equal(s.canUndo, false);
});
test('undo pressed before archive finishes still restores last', async () => {
  let release; const gate = new Promise(r => release = r); const calls = [];
  const { s } = make({ archive: async () => { await gate; calls.push('archive'); }, restore: async () => { calls.push('restore'); } }); await s.load();
  const a = s.archive(['a']), u = s.undo(); release(); await Promise.all([a, u]);
  assert.deepEqual(calls, ['archive', 'restore']);
});
test('a failed undo keeps the letter archived and can be retried', async () => {
  const { s } = make({ restore: async () => { throw new Error('offline'); } }); await s.load();
  await s.archive(['a']); await assert.rejects(s.undo());
  assert.deepEqual(ids(s), ['b']); assert.equal(s.canUndo, true);
});
test('kept letters stay kept after a reload; growth persists per account', async () => {
  const { s, storage, api } = make(); await s.load(); s.keep(['a']);
  assert.deepEqual(s.keptMails('friend').map(x => x.id), ['a']);
  const again = new TownState({ api, storage }); await again.load();
  assert.deepEqual(ids(again), ['b']); assert.equal(again.cleared, 1);
});
test('damaged storage does not stop the town', async () => {
  const { api } = make(); const s = new TownState({ api, storage: { getItem: () => '{bad', setItem: () => { throw new Error('full'); } } });
  await s.load(); s.keep(['a']); assert.deepEqual(ids(s), ['b']);
});
const typed = (id, role, email, x = {}) => ({ ...m(id), role, from: { name: id, email }, ...x });
test('buildings appear with the mail, can be removed and brought back, and are remembered', async () => {
  const mails = () => [typed('a', 'friend', 'a@x.com'), typed('b', 'hawker', 'b@shop.com')];
  const { s, storage, api } = make({ mail: async () => ({ account: 'me', mails: mails() }) }); await s.load();
  assert.deepEqual(s.built.sort(), ['friend', 'hawker']);
  s.remove('hawker'); assert.deepEqual(s.built, ['friend']); assert.equal(s.visitors.length, 1);
  const again = new TownState({ api, storage }); await again.load(); assert.deepEqual(again.built, ['friend']); assert.deepEqual(again.fresh, []);
  again.bringBack('hawker'); assert.equal(again.visitors.length, 2);
});
test('urgent mail is never hidden with its building', async () => {
  const { s } = make({ mail: async () => ({ account: 'me', mails: [typed('a', 'banker', 'a@bank.com', { urgent: true }), typed('b', 'banker', 'b@bank.com')] }) }); await s.load();
  s.remove('banker'); assert.deepEqual(s.visitors.map(v => v.name), ['a']);
});
test('moving one sender, and moving a whole company to work', async () => {
  const { s, storage, api } = make({ mail: async () => ({ account: 'me', mails: [typed('a', 'friend', 'a@firm.co'), typed('b', 'friend', 'b@mail.firm.co'), typed('c', 'friend', 'c@gmail.com'), typed('d', 'friend', 'd@gmail.com')] }) }); await s.load();
  const by = id => s.mails.find(x => x.id === id);
  assert.equal(s.move(s.keyOf(by('a')), 'courier'), 'firm.co'); assert.equal(by('b').role, 'courier');
  assert.equal(s.move(s.keyOf(by('c')), 'courier'), null); assert.equal(by('d').role, 'friend');
  s.move(s.keyOf(by('b')), 'owl'); assert.equal(by('b').role, 'owl'); assert.equal(by('a').role, 'courier');
  const again = new TownState({ api, storage }); await again.load(); assert.equal(again.mails.find(x => x.id === 'a').role, 'courier');
});
test('a profession changes only what means something else, and own moves win', async () => {
  const { s } = make({ mail: async () => ({ account: 'me', mails: [typed('a', 'travel', 'noreply@booking.com'), typed('b', 'travel', 'noreply@airline.com'), typed('c', 'guard', 'code@booking.com'), typed('d', 'driver', 'noreply@uber.com')] }) }); await s.load();
  const roles = () => s.mails.map(x => x.role);
  s.work('host'); assert.deepEqual(roles(), ['trade', 'travel', 'guard', 'driver']);
  s.work('driver'); assert.deepEqual(roles(), ['travel', 'travel', 'guard', 'courier']);
  s.move(s.keyOf(s.mails[3]), 'driver'); assert.equal(roles()[3], 'driver');
  s.work(''); assert.deepEqual(roles(), ['travel', 'travel', 'guard', 'driver']);
});
const spam = (id, verdict, name = 'a', email = 'a@firm.co') => ({ ...typed(id, 'stranger', email), from: { name, email }, labels: ['SPAM'], verdict, clues: [], guise: { role: 'owl', urgent: true, secret: false } });
test('only vouched letters join the queue; rescue moves them home and undo returns them', async () => {
  const calls = [];
  const { s } = make({ mail: async () => ({ account: 'me', mails: [typed('m', 'friend', 'm@x.com')] }), spam: async () => ({ letters: [spam('g', 'genuine'), spam('u', 'unsure', 'b'), spam('x', 'scam', 'c')] }), rescue: async i => { calls.push(['rescue', i]); }, unrescue: async i => { calls.push(['back', i]); } });
  await s.load(); await s.loadSpam();
  assert.deepEqual(s.visitors.map(v => v.mails[0].id).sort(), ['g', 'm']); assert.equal(s.alley.length, 3);
  await s.rescue(['g']); assert.equal(s.mails.find(m => m.id === 'g').role, 'owl'); assert.equal(s.visitors[0].urgent, true); assert.equal(s.alley.length, 2);
  await s.undo(); assert.equal(s.mails.find(m => m.id === 'g').role, 'stranger'); assert.equal(s.alley.length, 3);
  assert.deepEqual(calls, [['rescue', ['g']], ['back', ['g']]]);
});
test('a failed rescue leaves the letter in the alley', async () => {
  const { s } = make({ spam: async () => ({ letters: [spam('g', 'genuine')] }), rescue: async () => { throw new Error('offline'); } });
  await s.load(); await s.loadSpam(); await assert.rejects(s.rescue(['g'])); assert.equal(s.alley.length, 1); assert.equal(s.canUndo, false);
});
test('moving a sender never lets spam that borrows their name out of the alley', async () => {
  const { s } = make({ mail: async () => ({ account: 'me', mails: [typed('m', 'friend', 'm@firm.co')] }), spam: async () => ({ letters: [spam('x', 'scam')] }) });
  await s.load(); await s.loadSpam(); s.move(s.keyOf(s.mails[0]), 'courier');
  assert.equal(s.mails.find(m => m.id === 'x').role, 'stranger'); assert.equal(s.visitors.length, 1);
});
test('new mail joins without disturbing the rest; a new reply brings a kept letter back', async () => {
  let mails = [m('a'), m('b')]; const { s } = make({ mail: async () => ({ account: 'me', mails: mails.map(x => ({ ...x })) }) }); await s.load(); s.keep(['a']); await s.archive(['b']);
  assert.deepEqual(await s.refresh(), []); assert.equal(s.visitors.length, 0);
  mails = [{ ...m('a'), date: 9 }, m('c')];
  assert.deepEqual((await s.refresh()).map(x => x.id), ['a', 'c']); assert.deepEqual(ids(s), ['a', 'c']); assert.equal(s.mails.length, 3);
  await s.undo(); assert.deepEqual(ids(s), ['a', 'b', 'c']);
});
test('news from a removed building stays quiet', async () => {
  let mails = [m('a')]; const { s } = make({ mail: async () => ({ account: 'me', mails }) }); await s.load(); s.remove('friend'); mails = [m('a'), m('b')];
  assert.deepEqual(await s.refresh(), []);
});
test('mailboxes: choose one, and colleagues are work without being told', async () => {
  const at = (id, email, box) => ({ ...typed(id, 'friend', email), box });
  const { s } = make({ mail: async () => ({ account: 'me@gmail.com', mails: [at('a', 'ann@firm.co', 'me@firm.co'), at('b', 'x@other.co', 'me@firm.co'), at('c', 'c@gmail.com', 'me@gmail.com'), at('d', 'd@gmail.com', 'me@gmail.com'), at('e', 'e@list.org', 'list@list.org')] }) }); await s.load();
  assert.deepEqual(s.boxes.sort(), ['me@firm.co', 'me@gmail.com']); assert.deepEqual(s.mails.map(m => m.role), ['courier', 'friend', 'friend', 'friend', 'friend']);
  s.box = 'me@firm.co'; assert.equal(s.visitors.length, 2);
  s.move(s.keyOf(s.mails[0]), 'friend'); assert.equal(s.mails[0].role, 'friend');
});
test('another account is noticed, and its mail is never mixed in', async () => {
  let account = 'one'; const { s } = make({ mail: async () => ({ account, mails: [m(account)] }) }); await s.load();
  account = 'two'; assert.deepEqual(await s.refresh(), []); assert.equal(s.switched, true); assert.deepEqual(ids(s), ['one']);
});
