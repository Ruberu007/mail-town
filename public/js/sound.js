// Every sound is made here, from strings, bells, brass and noise. No recordings.
const N = { D2: 73.42, A2: 110, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196, A3: 220, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.26, F5: 698.46, G5: 783.99, A5: 880 };

/** A plucked gut string (Karplus-Strong). */
function pluck(ctx, out, t, f, vol = .5, long = 1.6) {
  const rate = ctx.sampleRate, size = Math.floor(rate * long), gap = Math.max(2, Math.round(rate / f)), buf = ctx.createBuffer(1, size, rate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < gap; i++) { last = last * .45 + (Math.random() * 2 - 1) * .55; d[i] = last; }
  for (let i = gap; i < size; i++) d[i] = (d[i - gap] + d[i - gap + 1]) * .4975;
  for (let i = 0; i < 400 && i < size; i++) d[size - 1 - i] *= i / 400;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g).connect(out); s.start(t);
}
function tone(ctx, out, t, { type = 'sine', f, to = f, vol = .3, attack = .01, hold = 0, fade = .3, cut }) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + attack + hold + fade);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setValueAtTime(vol, t + attack + hold); g.gain.exponentialRampToValueAtTime(.0001, t + attack + hold + fade);
  let end = g; if (cut) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(cut * .35, t); l.frequency.linearRampToValueAtTime(cut, t + attack * 2 + .04); g.connect(l); end = l; }
  o.connect(g); end.connect(out); o.start(t); o.stop(t + attack + hold + fade + .05);
}
function bell(ctx, out, t, f, vol = .3, long = 2.4) { for (const [m, v, d] of [[.5, .35, 1], [1, 1, .9], [1.19, .5, .7], [1.5, .35, .55], [2, .55, .45], [2.74, .25, .25], [3.76, .12, .15]]) tone(ctx, out, t, { f: f * m, vol: vol * v * .5, attack: .003, fade: long * d }); }
function brass(ctx, out, t, f, len, vol = .16) { for (const d of [-3, 3]) tone(ctx, out, t, { type: 'sawtooth', f: f * 2 ** (d / 1200), vol, attack: .035, hold: len, fade: .12, cut: f * 5 }); }
function noise(ctx, out, t, { from, to = from, q = 1, vol = .3, attack = .005, fade = .15 }) {
  const n = Math.floor(ctx.sampleRate * (attack + fade + .02)), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + attack + fade);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + attack + fade); s.connect(f).connect(g).connect(out); s.start(t);
}
const knock = (c, o, t, f = 170, vol = .5) => { tone(c, o, t, { f, to: f * .55, vol, attack: .002, fade: .09 }); noise(c, o, t, { from: f * 7, vol: vol * .4, fade: .03 }); };
const coin = (c, o, t, f, vol = .1) => { for (const m of [1, 1.53, 2.31]) tone(c, o, t, { f: f * m, vol: vol / m, attack: .001, fade: .28 }); };
const drum = (c, o, t, vol = .5) => { tone(c, o, t, { f: 118, to: 62, vol, attack: .002, fade: .24 }); noise(c, o, t, { from: 420, vol: vol * .25, fade: .05 }); };
const run = (notes, step, vol) => (c, o, t) => notes.forEach((n, i) => pluck(c, o, t + i * step, N[n], vol));
const calls = (notes, vol) => (c, o, t) => { let at = t; for (const [n, len] of notes) { brass(c, o, at, N[n], len, vol); at += len + .07; } };

export const CUES = {
  // what you do
  archive: (c, o, t) => { noise(c, o, t, { from: 900, to: 4200, q: .8, vol: .28, attack: .07, fade: .2 }); noise(c, o, t + .2, { from: 2600, q: 2, vol: .12, fade: .05 }); },
  keep: (c, o, t) => { knock(c, o, t, 150, .5); knock(c, o, t + .11, 190, .3); },
  undo: run(['A4', 'F4', 'D4'], .08, .4),
  rescue: calls([['D4', .1], ['A4', .1], ['D5', .35]], .13),
  open: run(['D4', 'A4'], .06, .35),
  // what happens
  grow: run(['D4', 'E4', 'F4', 'A4', 'B4', 'D5', 'E5', 'A5'], .055, .35),
  clear: (c, o, t) => ['D5', 'C5', 'A4', 'G4', 'A4', 'D4'].forEach((n, i) => bell(c, o, t + i * .3, N[n], .26, 2.2)),
  build: (c, o, t) => [0, .17, .34, .6].forEach((d, i) => knock(c, o, t + d, 210 - i * 12, .45)),
  // who comes to talk
  banker: (c, o, t) => [0, .07, .12, .21].forEach((d, i) => coin(c, o, t + d, 2100 + i * 230)),
  shopkeeper: (c, o, t) => { coin(c, o, t, 1900); coin(c, o, t + .09, 2400); knock(c, o, t + .2, 140, .3); },
  driver: (c, o, t) => [0, .13, .32, .45, .64, .77].forEach((d, i) => knock(c, o, t + d, i % 2 ? 330 : 270, .3)),
  guard: (c, o, t) => [0, .13, .26, .39].forEach((d, i) => drum(c, o, t + d, i === 3 ? .55 : .35)),
  newspaper: (c, o, t) => [0, .15, .3].forEach(d => bell(c, o, t + d, 1250, .13, .55)),
  bells: (c, o, t) => { bell(c, o, t, N.G4, .3, 2.6); bell(c, o, t + .45, N.D4, .3, 2.8); },
  hawker: (c, o, t) => [0, .09, .18, .32].forEach(d => { noise(c, o, t + d, { from: 7600, q: 5, vol: .22, fade: .1 }); coin(c, o, t + d, 3600, .025); }),
  stranger: (c, o, t) => { tone(c, o, t, { type: 'triangle', f: N.D2, to: N.D2 * .94, vol: .35, attack: .25, fade: 1.1 }); pluck(c, o, t + .25, N.F3, .3); },
  courier: calls([['D4', .1], ['G4', .24]], .11), jobs: calls([['G4', .1], ['A4', .1], ['D5', .28]], .11), chancery: (c, o, t) => { knock(c, o, t, 120, .6); knock(c, o, t + .28, 120, .6); },
  bills: (c, o, t) => { noise(c, o, t, { from: 3300, to: 2100, q: 4, vol: .16, attack: .02, fade: .12 }); noise(c, o, t + .17, { from: 2900, to: 3900, q: 4, vol: .16, attack: .02, fade: .14 }); },
  tech: (c, o, t) => [0, .08, .16, .24, .32].forEach(d => { noise(c, o, t + d, { from: 2400, q: 8, vol: .2, fade: .02 }); tone(c, o, t + d, { f: 900, vol: .07, attack: .001, fade: .04 }); }),
  gossip: run(['A4', 'C5', 'A4', 'E5'], .07, .3), friend: run(['D4', 'F4', 'A4', 'D5'], .07, .4), owl: run(['D3', 'A3', 'E4'], .12, .45), learning: run(['G3', 'B3', 'D4', 'G4'], .1, .38), music: run(['D3', 'A3', 'D4', 'F4', 'A4', 'D5'], .035, .4),
  travel: (c, o, t) => { noise(c, o, t, { from: 380, to: 800, q: .7, vol: .3, attack: .3, fade: .6 }); bell(c, o, t + .3, N.C5, .16, 1.3); }, health: run(['C5', 'E5', 'G5'], .09, .28), community: run(['F3', 'C4', 'F4', 'A4'], .1, .38), trade: (c, o, t) => { bell(c, o, t, 1560, .14, .7); coin(c, o, t + .16, 2200); }, post: calls([['C5', .1], ['G4', .22]], .1),
};

// Paper and clicks are thin beside strings, so they are lifted to match.
const LIFT = { archive: 2.6, bills: 6, tech: 4.5, hawker: 3, newspaper: 2.2, trade: 1.8, banker: 1.8, shopkeeper: 1.5, post: 1.8, courier: 1.6, jobs: 1.7, rescue: 1.4, health: 1.4, travel: 1.5 };
export function play(ctx, out, name, t) { const g = ctx.createGain(); g.gain.value = LIFT[name] ?? 1; g.connect(out); CUES[name](ctx, g, t); }
export const LOUD = 3;

/** The tiny bell: pure, high and soft, with a slow bloom and a long fade. */
const TINY = [1318.5, 1568, 2093, 1568, 1318.5];
export function tinyBell(ctx, out, i, t) {
  const f = TINY[i % TINY.length], soft = i > 2 ? .5 : 1;
  for (const [m, v, d] of [[1, 1, 1.5], [2.005, .16, .8], [2.76, .07, .45], [.5, .12, 1.1]]) tone(ctx, out, t, { f: f * m, vol: .058 * v * soft, attack: .009, fade: d });
}

// An original tune: [note, length in eighths]. Two verses and an answer, in D dorian.
const VERSE = [['D4', 2], ['F4', 1], ['G4', 2], ['A4', 1], ['C5', 2], ['B4', 1], ['A4', 3], ['G4', 2], ['E4', 1], ['F4', 2], ['G4', 1], ['E4', 2], ['C4', 1], ['D4', 3]];
const ANSWER = [['A4', 2], ['D5', 1], ['C5', 1], ['B4', 1], ['A4', 1], ['G4', 2], ['A4', 1], ['F4', 3], ['E4', 1], ['F4', 1], ['G4', 1], ['A4', 2], ['G4', 1], ['E4', 2], ['C4', 1], ['D4', 3]];
const BASS = ['D3', 'D3', 'C3', 'D3', 'G3', 'D3', 'C3', 'D3'], BEAT = .27;

export function room(ctx, out) {
  const wet = ctx.createConvolver(), g = ctx.createGain(), n = Math.floor(ctx.sampleRate * 1.4), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
  wet.buffer = b; g.gain.value = .22; const into = ctx.createGain(); into.connect(out); into.connect(wet).connect(g).connect(out); return into;
}
export function verse(ctx, out, t, part) {
  let at = 0; for (const [n, len] of part ? ANSWER : VERSE) { pluck(ctx, out, t + at * BEAT, N[n], .34, 1.5); if (len > 2) pluck(ctx, out, t + (at + 2) * BEAT, N[n] / 2, .12, 1); at += len; }
  BASS.forEach((n, i) => { pluck(ctx, out, t + i * 3 * BEAT, N[n], .26, 1.8); drum(ctx, out, t + i * 3 * BEAT, .1); drum(ctx, out, t + (i * 3 + 2) * BEAT, .05); });
  tone(ctx, out, t, { type: 'triangle', f: N.D3, vol: .035, attack: 1, hold: 24 * BEAT - 2, fade: 1.2 });
  return 24 * BEAT;
}

export class Sound {
  constructor() { this.on = true; this.music = false; this.volume = .5; this.last = {}; }
  /** Browsers allow sound only after a click or key press. */
  wake() {
    if (!this.ctx) { try { const C = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!C) return; this.ctx = new C(); } catch { return; }
      this.master = this.ctx.createGain(); const limit = this.ctx.createDynamicsCompressor(); this.master.connect(limit).connect(this.ctx.destination); this.fx = room(this.ctx, this.master); this.tune = this.ctx.createGain(); this.tune.connect(room(this.ctx, this.master)); this.set({}); }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  set({ on = this.on, music = this.music, volume = this.volume }) {
    Object.assign(this, { on, music, volume });
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(volume ** 1.6 * LOUD, this.ctx.currentTime, .03); this.tune.gain.setTargetAtTime(music ? .45 : 0, this.ctx.currentTime, .25);
    if (music && !this.playing) this.play(); 
  }
  cue(name) {
    if (!this.on || !this.ctx || !CUES[name]) return;
    const now = performance.now(); if (now - (this.last[name] ?? -1e9) < 120) return; this.last[name] = now;
    play(this.ctx, this.fx, name, this.ctx.currentTime + .02);
  }
  /** The whole little tune by the audio clock, which keeps going behind other windows. */
  peal(times) { if (this.on && this.ctx) times.forEach((t, i) => tinyBell(this.ctx, this.fx, i, this.ctx.currentTime + .05 + t)); }
  ring(i) { if (this.on && this.ctx) tinyBell(this.ctx, this.fx, i, this.ctx.currentTime + .01); }
  play() {
    this.playing = true; let next = this.ctx.currentTime + .1, i = 0;
    const more = () => { if (!this.music) { this.playing = false; return; } if (this.ctx.state === 'running' && next < this.ctx.currentTime + 1.5) { next = Math.max(next, this.ctx.currentTime + .05); next += verse(this.ctx, this.tune, next, i++ % 4 > 1); if (i % 4 === 0) next += BEAT * 3; } setTimeout(more, 400); };
    more();
  }
}
