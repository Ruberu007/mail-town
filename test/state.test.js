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
