import { $, el, fill, toast } from './ui.js';
import { Minstrel } from './minstrel.js';
import { Sound } from './sound.js';

const KEY = 'mail-town:feel', EVERY = 3 * 60_000;
const PEOPLE = new Set(['friend', 'courier']);
export const wants = (level, mail) => level !== 'off' && !mail.secret && mail.role !== 'stranger' && (level === 'all' || mail.urgent || PEOPLE.has(mail.role));
/** Names only: a notice can show on a locked or shared screen. */
export function noticeText(mails) {
  const names = [...new Set(mails.map(m => (m.from.name || m.from.email).slice(0, 40)))], urgent = mails.some(m => m.urgent);
  const who = names.length > 2 ? `${names[0]}, ${names[1]} and ${names.length - 2} more` : names.join(' and ');
  return `${urgent ? 'Urgent letter from' : mails.length > 1 ? 'New letters from' : 'New letter from'} ${who}`;
}

/** Sounds, notices and the look-out for new mail. */
export class Feel {
  /** onMusic(here, playing): the minstrel comes, goes, starts or rests. */
  constructor(onMusic = () => {}) {
    this.sound = new Sound(); this.onMusic = onMusic; this.minstrel = new Minstrel(this.sound, on => onMusic(this.sound.music, on)); this.level = 'important';
    try { const s = JSON.parse(localStorage.getItem(KEY)) ?? {}; this.sound.set({ on: s.on !== false, music: s.music === true, volume: s.volume >= 0 && s.volume <= 1 ? s.volume : .5 }); if (['off', 'important', 'all'].includes(s.level)) this.level = s.level; } catch { /* the usual settings */ }
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { this.sound.wake(); this.minstrel.play(); }, true);
    globalThis.document?.addEventListener('visibilitychange', () => this.minstrel.play());
    this.label();
  }
  save() { const { on, music, volume } = this.sound; try { localStorage.setItem(KEY, JSON.stringify({ on, music, volume, level: this.level })); } catch { /* not kept */ } this.label(); }
  label() { const quiet = !this.sound.on && !this.sound.music; $('sound').textContent = quiet ? 'Sound off' : 'Sound'; this.onMusic(this.sound.music, this.minstrel.playing); }
  mute() { const on = !(this.sound.on || this.sound.music); this.sound.set({ on, music: false }); this.save(); toast(on ? 'Sounds on' : 'Sounds off'); if (on) this.sound.cue('open'); }

  /** How this copy of the town can reach you outside its own page. */
  async outside() {
    if (!('Notification' in globalThis)) return null;
    return { state: async () => ({ granted: 'granted', denied: 'denied' })[Notification.permission] ?? 'prompt', ask: async () => (await Notification.requestPermission()) === 'granted' ? 'granted' : 'denied', show: async body => { const n = new Notification('Mail Town', { body, icon: '/icon.svg', tag: 'mail-town' }); n.onclick = () => { focus(); n.close(); }; }, badge: async () => {} };
  }
  async arrived(mails, waiting, call) {
    const heard = mails.filter(m => wants(this.level, m));
    if (!heard.length) return;
    const text = noticeText(heard); call(heard.find(m => m.urgent) ?? heard[0], text);
    try { const o = await this.outside(); if (o && await o.state() === 'granted') { await o.show(text); await o.badge(waiting); } } catch (e) { console.warn(e); }
  }
  async badge(n) { try { (await this.outside())?.badge(n); } catch { /* only a decoration */ } }

  /** Looks for new mail while the town is open. Trouble makes it look less often, never louder. */
  watch(look) {
    clearTimeout(this.timer); let failed = 0;
    const next = () => { this.timer = setTimeout(async () => { try { await look(); failed = 0; } catch (e) { failed++; console.warn(e); } if (failed < 5) next(); }, EVERY * 2 ** Math.min(failed, 3)); };
    next();
  }
  stop() { clearTimeout(this.timer); }

  async dialog(sample, check_) {
    const s = this.sound, d = $('dialog'), check = (id, label, note, on, act) => { const b = el('input', { type: 'checkbox', id, checked: on, onchange: () => { act(b.checked); this.save(); } }); return el('label', { className: 'set' }, b, el('div', {}, el('b', { textContent: label }), el('span', { textContent: note }))); };
    const volume = el('input', { type: 'range', id: 'volume', min: 0, max: 1, step: .05, value: s.volume, oninput: () => s.set({ volume: Number(volume.value) }), onchange: () => { this.save(); s.cue('open'); } });
    const note = el('p', { className: 'fine' }), level = el('select', { id: 'level', onchange: async () => { this.level = level.value; this.save(); await tell(true); } }, el('option', { value: 'important', textContent: 'Urgent letters and people' }), el('option', { value: 'all', textContent: 'Every new letter' }), el('option', { value: 'off', textContent: 'Nothing' }));
    level.value = this.level;
    const allow = el('button', { type: 'button', textContent: 'Allow notices on this computer', hidden: true, onclick: () => tell(true) });
    const tell = async ask => {
      const o = await this.outside().catch(() => null); let state = o ? await o.state().catch(() => 'unavailable') : 'unavailable';
      if (ask && state === 'prompt' && this.level !== 'off') state = await o.ask().catch(() => 'denied');
      allow.hidden = state !== 'prompt' || this.level === 'off';
      note.textContent = this.level === 'off' ? 'New visitors still join the queue, without a bell.' : state === 'granted' ? 'You also get a notice from your computer while the town is open, even behind other windows.' : state === 'denied' ? 'Notices from your computer are blocked in its settings. The town still tells you here.' : state === 'prompt' ? 'The town tells you here. It can also use your computer’s notices.' : 'The town tells you here while it is open. This browser cannot show notices from your computer.';
    };
    fill(d, el('h2', { id: 'dialog-title', textContent: 'Sounds and notices' }),
      check('fx', 'Town sounds', 'Bells, hooves, strings and paper. Press M to mute.', s.on, on => { s.set({ on }); s.cue('open'); }),
      check('tune', 'Town minstrel', 'He stands on the piazza and plays Greensleeves while the town is open, on an instrument that suits the building you visit. Click him to let him rest or play again.', s.music, music => { s.wake(); s.set({ music }); this.minstrel.resting = false; this.minstrel.play(); }),
      el('label', { className: 'job' }, el('b', { textContent: 'Volume' }), volume),
      el('label', { className: 'job' }, el('b', { textContent: 'Tell me about' }), level), note,
      el('p', { className: 'fine', textContent: 'The town looks for new mail every 3 minutes while it is open. The sender walks in and rings a tiny bell. Notices show who wrote, never what.' }),
      el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Done', onclick: () => d.close() }), el('button', { textContent: 'See a sample', onclick: () => { d.close(); sample(); } }), check_ && el('button', { textContent: 'Check for mail now', onclick: () => { d.close(); check_(); } }), allow));
    d.showModal(); await tell(false);
  }
}
