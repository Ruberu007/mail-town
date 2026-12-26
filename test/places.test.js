import test from 'node:test';
import assert from 'node:assert/strict';
import { arrange, ORDER, PLACES, town } from '../public/js/places.js';

test('every combination size gets its own plots, with room between', () => {
  for (let n = 0; n <= ORDER.length; n++) {
    arrange([]); arrange(ORDER.slice(0, n));
    const at = town.built.map(r => [PLACES[r].r, PLACES[r].b]);
    assert.equal(at.length, n);
    for (let i = 0; i < n; i++) { assert.ok(Math.hypot(...at[i]) < town.wall - 1); for (let j = 0; j < i; j++) assert.ok(Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]) > 8.5, `${n}: ${town.built[i]} / ${town.built[j]}`); }
  }
});
test('removing one building leaves the others where they stand', () => {
  arrange(ORDER.slice(0, 8)); const before = ORDER.slice(0, 8).map(r => PLACES[r].plot);
  arrange(ORDER.slice(0, 8).filter(r => r !== 'friend'));
  assert.deepEqual(ORDER.slice(1, 8).map(r => PLACES[r].plot), before.slice(1));
});
