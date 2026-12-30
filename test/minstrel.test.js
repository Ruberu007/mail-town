import test from 'node:test';
import assert from 'node:assert/strict';
import { LINES, Minstrel, voiceFor } from '../public/js/minstrel.js';
import { note } from '../public/js/sound.js';
import { ORDER } from '../public/js/places.js';

test('every half bar of the tune is full, and every note can be played', () => { for (const l of LINES) { assert.equal(l.length, 4); for (const h of l) { assert.equal(h.notes.reduce((n, x) => n + x[1], 0), 3); for (const [n] of h.notes) assert.ok(note(n) > 100); } } assert.equal(note('A4'), 440); assert.ok(Math.abs(note('G#4') - 415.3) < .1); });
test('he keeps playing, rests and returns at a click, and stops when music is off', () => {
  const heard = [], s = { music: false, ctx: {} }, m = new Minstrel(s, on => heard.push(on)); let lines = 0;
  const go = m.go; m.go = function () { if (this.may) { lines++; if (!this.playing) { this.playing = true; heard.push(true); } } else go.call(this); };
  m.play(); assert.equal(lines, 0); s.music = true; m.play(); m.play(); assert.equal(lines, 1); for (let i = 0; i < 20; i++) m.go(); assert.equal(lines, 21); assert.equal(m.playing, true);
  assert.equal(m.toggle(), true); m.go(); assert.equal(m.playing, false); m.play(); assert.equal(lines, 21); assert.equal(m.toggle(), false); assert.equal(lines, 22);
  s.music = false; m.go(); assert.equal(m.playing, false); assert.deepEqual(heard, [true, false, true, false]);
});
test('each building has an instrument', () => { for (const r of ORDER) assert.match(voiceFor(r), /^(lute|harp|recorder|organ)$/); assert.equal(voiceFor('owl'), 'organ'); });
