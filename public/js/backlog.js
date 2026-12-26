import { $, el, fill, plural, button, when, toast, ask, closeButton, frame, link } from './ui.js';
import { PLACES } from './places.js';
import { movedRole } from '../../shared/visitors.js';

const AGE_NAMES = { 7: 'Older than a week', 30: 'Older than a month', 180: 'Older than 6 months', 365: 'Older than a year' };
const SHORT = { 7: '1 week', 30: '1 month', 180: '6 months', 365: '1 year' };
const CAREFUL = new Set(['friend', 'courier', 'banker', 'owl', 'chancery', 'trade', 'health', 'post', 'jobs']);
const PAGE = 60;
const EMPTY = { phase: 'idle', total: 0, sorted: 0, left: 0, crowds: [], canUndo: false, error: null };

/** Backlog mode: crowds by sender, cleared many letters at a time. */
export class BacklogView {
  constructor({ request, trouble, may, stage, account, isDemo, stopVisiting, town, wrong, sound }) {
    Object.assign(this, { request, trouble, may, stage, account, isDemo, stopVisiting, town, wrong, sound, data: EMPTY, selected: null, place: null, crowd: null, days: 7, limit: PAGE, active: false, busy: false });
  }
  get crowds() { return this.data.crowds.filter(c => !this.town().hidden.has(c.role)); }
  get visible() { return this.place ? this.crowds.filter(c => c.role === this.place) : this.crowds; }
  /** Applies the reader's own choices to what the server sorted. */
  own(data) { for (const c of data.crowds) c.role = movedRole(c.key, this.town().moved, this.town().profession); const t = this.town(); if (t.arrive(data.crowds.map(c => c.role)).length) t.save(); t.fresh = []; return data; }
  refresh() { this.selected = this.crowd = this.place = null; this.lookedAt = undefined; this.own(this.data); }
  get sorting() { return this.data.phase === 'counting' || this.data.phase === 'sorting'; }

  /** Another Gmail: nothing of the last one may stay. */
  reset() { this.data = EMPTY; this.selected = this.place = this.crowd = null; this.most = {}; this.limit = PAGE; this.busy = false; }

  async enter() {
    this.active = true; this.lookedAt = undefined; this.draw();
    try { this.take(await this.request('/api/backlog')); } catch (e) { return this.trouble(e); }
    if (this.data.phase === 'idle') await this.scan(); else this.poll();
  }
  leave() { this.active = false; clearTimeout(this.timer); }
  async scan(fresh = false) {
    if (fresh) { this.selected = this.crowd = null; }
    try { this.take(await this.request('/api/backlog/scan', { fresh })); this.poll(); } catch (e) { this.trouble(e); }
  }
  poll() {
    clearTimeout(this.timer);
    if (!this.active || !this.sorting) return;
    this.timer = setTimeout(async () => {
      try { const d = await this.request('/api/backlog'); if (!this.active) return; if (!this.busy) this.take(d); this.poll(); }
      catch (e) { if (this.active) this.trouble(e); }
    }, 900);
  }
  take(data) {
    const was = this.data.phase;
    this.data = this.own(data);
    if (data.phase === 'stopped' && was !== 'stopped') { this.data = data; this.trouble(Object.assign(new Error(data.error), { code: data.code })); }
    if (this.active) this.draw({ polled: true });
  }

  async choose(key, focus) {
    this.selected = key; this.crowd = null; this.draw(); this.sound(this.data.crowds.find(c => c.key === key)?.role);
    if (focus) $('list').querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    try {
      const crowd = await this.request('/api/backlog/crowd?key=' + encodeURIComponent(key));
      if (this.selected !== key) return;
      crowd.role = movedRole(crowd.key, this.town().moved, this.town().profession); this.crowd = crowd;
      // For people and official mail, start with only the oldest letters.
      const wanted = CAREFUL.has(crowd.role) ? [365, 180, 30, 7] : [7];
      this.days = wanted.find(d => crowd.ages.find(a => a.days === d).count) ?? 7;
      const d = await this.request('/api/backlog'); // checking may have moved strays out
      if (!this.busy) this.data = this.own(d);
      this.draw();
    } catch (e) { if (this.selected === key) { this.selected = null; this.draw(); this.trouble(e); } }
  }
  step(by) {
    const all = this.visible; if (!all.length || this.busy) return;
    const at = all.findIndex(c => c.key === this.selected);
    this.choose(all[at < 0 ? 0 : (at + by + all.length) % all.length].key, true);
  }
  close() { this.selected = this.crowd = null; this.draw(); }

  archive() {
    const c = this.crowd; if (!c || this.busy || !this.may()) return;
    const count = c.ages.find(a => a.days === this.days).count, days = this.days;
    if (!count) return;
    ask(`Archive ${plural(count, 'letter')} from ${c.name}?`, [`${AGE_NAMES[days]}. They leave your inbox but stay in Gmail under All Mail. You can undo this.`], `Archive ${plural(count, 'letter')}`, () => this.run(async () => {
      const at = this.visible.findIndex(v => v.key === c.key);
      const got = await this.request('/api/backlog/archive', { key: c.key, days });
      this.sound('archive'); toast(`${plural(got.count, 'letter')} from ${got.name} archived`);
      this.data = this.own(got.backlog);
      const next = this.visible.some(v => v.key === c.key) ? this.visible[at + 1] : this.visible[at];
      if (next) this.choose(next.key, true); else this.close();
    }));
  }
  undo() {
    if (!this.data.canUndo || this.busy) return;
    return this.run(async () => { const got = await this.request('/api/backlog/undo', {}); this.sound('undo'); toast(`${plural(got.count, 'letter')} from ${got.name} are back`); this.data = this.own(got.backlog); this.crowd = null; if (this.selected) this.choose(this.selected); });
  }
  async run(job) {
    this.busy = true; this.draw();
    // Clearing hundreds of letters can take minutes, so say how far it is.
    const watch = setInterval(async () => { try { const { moving } = await this.request('/api/backlog'), b = $('talk').querySelector('.main'); if (this.busy && moving && b) b.textContent = `${moving.done.toLocaleString()} of ${moving.total.toLocaleString()} done…`; } catch { /* the job itself reports trouble */ } }, 900);
    try { await job(); }
    catch (e) {
      this.trouble(e);
      try { this.data = this.own(await this.request('/api/backlog')); } catch { /* already told */ }
      if (this.data.crowds.some(c => c.key === this.selected)) this.choose(this.selected); else this.selected = this.crowd = null;
    }
    clearInterval(watch); this.busy = false; this.draw(); this.poll();
  }
  filter(role) { this.place = this.place === role ? null : role; this.selected = this.crowd = null; this.limit = PAGE; this.draw(); }
  get gmailLink() { const q = `in:inbox (${this.crowd.addresses.slice(0, 10).map(a => `from:${a}`).join(' OR ')})`; return `https://mail.google.com/mail/?authuser=${encodeURIComponent(this.account() ?? '')}#search/${encodeURIComponent(q)}`; }
  open() { if (this.isDemo()) return toast('These are demo letters, so there is nothing to open.'); $('talk').querySelector('a[data-key=o]')?.click(); }
  key(k) { return { z: () => this.undo(), n: () => this.step(1), p: () => this.step(-1), arrowdown: () => this.step(1), arrowup: () => this.step(-1), escape: () => (this.selected ? this.close() : this.place && this.filter(this.place)), ...(this.crowd && { a: () => this.archive(), o: () => this.open() }) }[k]; }

  visitorOf(c) { return { key: 'old|' + c.key, pick: c.key, name: c.name, role: c.role, urgent: false, latest: 0, count: c.count }; }
  /** Size from the most letters ever seen for a place, the pile from what is left there. */
  facts() {
    const out = {}; this.most ??= {};
    for (const c of this.crowds) (out[c.role] ??= { waiting: 0 }).waiting += c.count;
    for (const role of Object.keys(PLACES)) {
      const f = out[role] ??= { waiting: 0 }, most = this.most[role] = Math.max(this.most[role] ?? 0, f.waiting);
      Object.assign(f, { level: most > 500 ? 3 : most > 60 ? 2 : 1, pile: f.waiting ? Math.min(1, .08 + Math.sqrt(f.waiting / 1500)) : 0, state: most && !f.waiting && !this.sorting ? 'clear' : null });
    }
    return out;
  }

  draw({ polled = false } = {}) {
    if (!this.active) return;
    const d = this.data, all = this.visible, list = $('list'), unsorted = d.total - d.sorted, left = this.crowds.reduce((n, c) => n + c.count, 0) + (this.sorting || d.phase === 'stopped' ? unsorted : 0);
    $('waiting').textContent = d.phase === 'counting' ? `Counting old letters… ${d.total.toLocaleString()}` : d.phase === 'idle' ? 'Looking for old letters…' : left ? `${plural(left, 'old letter')}${this.sorting ? '' : ` from ${plural(this.crowds.length, 'sender')}`}` : 'No backlog left. The town is clear.';
    $('growth').textContent = d.phase === 'sorting' && d.paged ? `Sorted ${d.total.toLocaleString()} so far…` : d.phase === 'paused' ? `The newest ${d.total.toLocaleString()} old letters are sorted` : d.phase === 'sorting' ? `Sorted ${d.sorted.toLocaleString()} of ${d.total.toLocaleString()}` : d.phase === 'stopped' ? 'Sorting stopped before the end' : d.phase === 'done' ? 'Starred mail and the last 7 days are left out' : '';
    $('bar').max = d.total || 1; $('bar').value = d.phase === 'counting' ? 0 : d.sorted;
    $('bar').hidden = d.paged || d.phase === 'done' || d.phase === 'idle';
    const go = $('connect');
    go.hidden = this.sorting || d.phase === 'idle'; go.className = ['stopped', 'paused'].includes(d.phase) ? 'main' : '';
    go.textContent = d.phase === 'stopped' ? 'Continue sorting' : d.phase === 'paused' ? 'Sort 1,000 more' : 'Sort again';
    $('undo').disabled = !d.canUndo || this.busy;
    // Rows would jump under the pointer while counts are still changing.
    if (!(polled && this.sorting && list.matches(':hover, :focus-within') && list.children.length > 1)) {
      fill(list, this.place && el('li', { className: 'chip' }, el('button', { onclick: () => this.filter(this.place) }, el('b', { textContent: `Only ${PLACES[this.place].place}` }), el('i', { textContent: 'Show all' }))),
        ...all.slice(0, this.limit).map(c => { const b = el('button', { onclick: () => this.choose(c.key) }, el('b', { textContent: c.name }), el('i', { textContent: c.count.toLocaleString() }), el('span', { textContent: PLACES[c.role].who })); if (c.key === this.selected) b.setAttribute('aria-current', 'true'); return el('li', {}, b); }),
        all.length > this.limit && el('li', { className: 'more' }, el('button', { textContent: `Show ${Math.min(PAGE, all.length - this.limit)} more of ${plural(all.length - this.limit, 'sender')}`, onclick: () => { this.limit += PAGE; this.draw(); } })),
        this.place && !all.length && el('li', {}, el('p', { textContent: 'No old letters for this place.' })));
    }
    const stage = this.stage();
    if (stage) {
      stage.select(this.selected);
      stage.build(this.town().built);
      stage.select(this.selected && 'old|' + this.selected);
      stage.sync(all.map(c => this.visitorOf(c)), { crowds: true });
      stage.setPlaces(this.facts());
      const row = d.crowds.find(c => c.key === this.selected), where = row?.role ?? this.place;
      if (where !== this.lookedAt) { this.lookedAt = where; if (where) stage.focus(where); else stage.whole(); }
    }
    if (!polled || !this.crowd) this.card();
    stage?.setCover($('talk').hidden ? 0 : $('talk').offsetHeight + 20);
  }
  card() {
    const box = $('talk'), row = this.data.crowds.find(c => c.key === this.selected), c = this.crowd;
    box.hidden = !row;
    if (!row) return;
    const cast = PLACES[row.role], close = closeButton(() => this.close());
    if (!c) return fill(box, close, el('h3', { textContent: row.name }), el('p', { textContent: this.busy ? 'Working…' : 'Checking these letters…' }));
    const count = c.ages.find(a => a.days === this.days).count, choices = c.ages.filter((a, i) => a.count && a.count !== c.ages[i + 1]?.count);
    fill(box, close, frame(this.stage(), this.visitorOf(row)),
      el('div', { className: 'who' }, el('span', {}, el('b', { textContent: c.name }), ` ${cast.who}`), el('span', { textContent: plural(c.count, 'old letter') })),
      el('p', { className: 'hello', textContent: CAREFUL.has(c.role) ? 'These may matter. Look before you clear.' : 'We have been waiting for ages.' }),
      el('ul', { className: 'samples' }, ...c.samples.map(s => el('li', {}, el('span', { textContent: s.subject }), el('time', { textContent: when(s.date) })))),
      choices.length > 1 && el('div', { className: 'ages', role: 'group', ariaLabel: 'Older than' }, el('span', { textContent: 'Older than' }), ...choices.map(a => { const b = el('button', { onclick: () => { this.days = a.days; this.card(); } }, SHORT[a.days], el('b', { textContent: a.count.toLocaleString() })); b.setAttribute('aria-pressed', String(a.count === count)); return b; })),
      el('div', { className: 'row' }, el('button', { className: 'main', disabled: this.busy, onclick: () => this.archive() }, this.busy ? 'Archiving…' : `Archive ${plural(count, 'letter')}`, el('kbd', { textContent: 'A' })),
        button('Leave them', 'N', () => this.step(1)), this.isDemo() ? button('See in Gmail', 'O', () => this.open()) : link('See in Gmail', 'O', this.gmailLink), c.unsubscribe && button('Stop visiting', null, () => this.stopVisiting(c.name, c.unsubscribe)), button('Wrong building?', null, () => this.wrong(c.key, c.name), 'quiet')));
  }
}
