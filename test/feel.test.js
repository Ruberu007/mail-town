import test from 'node:test';
import assert from 'node:assert/strict';
import { noticeText, wants } from '../public/js/feel.js';
import { CUES } from '../public/js/sound.js';
import { ORDER } from '../public/js/places.js';

const l = (name, role, x = {}) => ({ from: { name, email: 'a@b.c' }, subject: 'PRIVATE', role, ...x });
test('important means urgent letters and people; codes and spam never', () => {
  assert.deepEqual([l('a', 'hawker'), l('b', 'friend'), l('c', 'banker', { urgent: true }), l('d', 'guard', { secret: true, urgent: true }), l('e', 'stranger')].map(m => wants('important', m)), [false, true, true, false, false]);
  assert.equal(wants('all', l('a', 'hawker')), true); assert.equal(wants('all', l('d', 'guard', { secret: true })), false); assert.equal(wants('off', l('b', 'friend', { urgent: true })), false);
});
test('a notice says who, never what', () => {
  const t = noticeText([l('Ann', 'friend'), l('Ben', 'friend'), l('Cy', 'friend')]);
  assert.equal(t, 'New letters from Ann, Ben and 1 more'); assert.doesNotMatch(t, /PRIVATE/); assert.equal(noticeText([l('Bank', 'banker', { urgent: true })]), 'Urgent letter from Bank');
});
test('every kind of visitor has a sound', () => { for (const r of ORDER) assert.equal(typeof CUES[r], 'function', r); });
