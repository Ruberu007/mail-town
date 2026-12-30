import { note, pluck, room, tone } from './sound.js';

// Greensleeves, England, 1500s. One entry is half a bar of six: its chord, then [note, length in eighths].
const half = (chord, ...notes) => ({ chord, notes });
const RISE = [half('Am', ['C5', 2], ['D5', 1]), half('Am', ['E5', 1.5], ['F#5', .5], ['E5', 1]), half('G', ['D5', 2], ['B4', 1]), half('G', ['G4', 1.5], ['A4', .5], ['B4', 1])];
const HIGH = [half('C', ['G5', 3]), half('C', ['G5', 1.5], ['F#5', .5], ['E5', 1]), half('G', ['D5', 2], ['B4', 1]), half('G', ['G4', 1.5], ['A4', .5], ['B4', 1])];
const TURN = [half('Am', ['C5', 2], ['A4', 1]), half('Am', ['A4', 1.5], ['G#4', .5], ['A4', 1]), half('E', ['B4', 2], ['G#4', 1]), half('E', ['E4', 3])];
const HOME = [half('Am', ['C5', 1.5], ['B4', .5], ['A4', 1]), half('E', ['G#4', 1.5], ['F#4', .5], ['G#4', 1]), half('Am', ['A4', 3]), half('Am', ['A4', 3])];
export const LINES = [RISE, TURN, RISE, HOME, HIGH, TURN, HIGH, HOME];
const CHORDS = { Am: ['A2', 'E3', 'C4'], G: ['G2', 'D3', 'B3'], C: ['C3', 'G3', 'E4'], E: ['E2', 'B2', 'G#3'] };
const EIGHTH = .34, LOWER = 2 ** (-5 / 12); // a fourth lower than written: warmer

/** Each instrument plays one note: (ctx, out, time, pitch, seconds, loudness). */
const VOICES = {
  lute: (c, o, t, f, s, v) => pluck(c, o, t, f, v, 1.9, .8),
  harp: (c, o, t, f, s, v) => { pluck(c, o, t, f, v * .7, 2.6, .88); tone(c, o, t, { f, vol: v * .16, attack: .012, fade: 1.5 }); },
  recorder: (c, o, t, f, s, v) => { for (const [m, k] of [[1, .3], [2, .035], [3, .02]]) tone(c, o, t, { f: f * m, vol: v * k, attack: .06, hold: Math.max(.02, s - .16), fade: .16 }); },
  organ: (c, o, t, f, s, v) => { for (const [m, k] of [[.5, .1], [1, .2], [2, .07], [4, .015]]) tone(c, o, t, { f: f * m, vol: v * k, attack: .09, hold: Math.max(.02, s - .12), fade: .35 }); },
};
/** What is heard at each building. Everywhere else he plays his lute. */
const AT = { owl: 'organ', community: 'organ', chancery: 'organ', bells: 'organ', friend: 'harp', health: 'harp', learning: 'harp', gossip: 'harp', travel: 'recorder', newspaper: 'recorder', driver: 'recorder', hawker: 'recorder', post: 'recorder' };
export const voiceFor = role => AT[role] ?? 'lute';

/** Plays one line at time t, and says how long it lasts. */
export function line(ctx, out, t, i, voice = 'lute') {
  let at = t;
  for (const { chord, notes } of LINES[i % LINES.length]) {
    // The left hand stays on soft strings, under whatever carries the tune
    CHORDS[chord].forEach((n, k) => pluck(ctx, out, at + k * EIGHTH, note(n) * LOWER, k ? .1 : .17, 1.7, .86));
    let n = at; for (const [name, len] of notes) { VOICES[voice](ctx, out, n, note(name) * LOWER, len * EIGHTH, n === at ? .34 : .28); n += len * EIGHTH; }
    at += 3 * EIGHTH;
  }
  return at - t;
}

/** He plays line after line while music is on. A click lets him rest, and another brings him back. */
export class Minstrel {
  constructor(sound, onPlay = () => {}) { Object.assign(this, { sound, onPlay, next: 0, voice: 'lute', playing: false, resting: false }); }
  get may() { const s = this.sound; return Boolean(s.music && s.ctx && !this.resting && !globalThis.document?.hidden); }
  /** The building you are at decides the instrument, from the next line on. */
  at(role) { this.voice = voiceFor(role); }
  /** Starts him, if he may play and does not already. */
  play() { if (this.may && !this.playing) this.go(); }
  /** He finishes his line before he rests, so the tune never breaks off. */
  toggle() { this.resting = !this.resting; this.play(); return this.resting; }
  go() {
    if (!this.may) { if (this.playing) { this.playing = false; this.onPlay(false); } return; }
    const s = this.sound; this.out ??= room(s.ctx, s.tune);
    const now = s.ctx.currentTime, start = Math.max(now + .06, Math.min(this.until ?? 0, now + .5)), long = line(s.ctx, this.out, start, this.next++, this.voice);
    this.until = start + long; if (!this.playing) { this.playing = true; this.onPlay(true); }
    this.timer = setTimeout(() => this.go(), (this.until - now - .2) * 1000);
  }
}
