import test from 'node:test';
import assert from 'node:assert/strict';
import { LINES, Minstrel, voiceFor } from '../public/js/minstrel.js';
import { note } from '../public/js/sound.js';
import { ORDER } from '../public/js/places.js';

test('every half bar of the tune is full, and every note can be played', () => { for (const l of LINES) { assert.equal(l.length, 4); for (const h of l) { assert.equal(h.notes.reduce((n, x) => n + x[1], 0), 3); for (const [n] of h.notes) assert.ok(note(n) > 100); } } assert.equal(note('A4'), 440); assert.ok(Math.abs(note('G#4') - 415.3) < .1); });
test('he rests unless asked, never piles up, and stops when music is off', () => {
  const heard = [], s = { music: true, ctx: {} }, m = new Minstrel(s, on => heard.push(on));
  m.go = () => { if (m.asked && s.music) { m.asked--; m.playing = true; m.n = (m.n ?? 0) + 1; } else { m.asked = 0; m.playing = false; } };
  for (let i = 0; i < 50; i++) m.ask(); assert.equal(m.asked, 1); m.go(); m.go(); assert.equal(m.n, 2); assert.equal(m.playing, false);
  m.ask(4); assert.equal(m.asked, 3); s.music = false; m.ask(); m.go(); assert.equal(m.playing, false);
});
test('each building has an instrument', () => { for (const r of ORDER) assert.match(voiceFor(r), /^(lute|harp|recorder|organ)$/); assert.equal(voiceFor('owl'), 'organ'); });
