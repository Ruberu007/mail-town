import { crowdIdentity } from '../shared/visitors.js';

const DAY = 86400e3;
export const AGES = [7, 30, 180, 365];
const LOT = 1000; // the most Gmail changes in one request
const SAFE_ADDRESS = /^[^\s"(){}<>]+@[a-z0-9.-]+$/;

export const memoryStore = () => { let steps = []; return { load: async () => structuredClone(steps), save: async s => { steps = structuredClone(s); } }; };
const problem = (message, code = 'BAD_INPUT') => Object.assign(new Error(message), { code, known: true });
const n = x => x.toLocaleString('en-US');

/** Sorts old mail into crowds by sender. Runs in Node, and in the browser for the demo. */
export class Backlog {
  constructor({ gmail, store, now = Date.now, random = Math.random }) {
    Object.assign(this, { gmail, store, now, random, steps: [], lot: LOT, moving: null, queue: Promise.resolve() });
    this.reset();
    this.ready = store.load().then(s => { this.steps = s; });
  }

  reset() {
    Object.assign(this, { run: (this.run ?? 0) + 1, phase: 'idle', error: null, total: 0, age: new Map(), pending: new Set(), crowds: new Map(), home: new Map(), senders: new Map(), working: null });
  }

  snapshot() {
    const crowds = [...this.crowds.values()].filter(c => c.ids.size).map(c => ({ key: c.key, name: c.name, role: c.role, count: c.ids.size })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return { phase: this.phase, error: this.error, code: this.error && this.errorCode, total: this.total, sorted: this.total - this.pending.size, left: crowds.reduce((s, c) => s + c.count, 0) + this.pending.size, crowds, canUndo: this.steps.length > 0, moving: this.moving };
  }

  /** Starts, or carries on after a stop. Never rejects: the snapshot says what happened. */
  scan({ fresh = false } = {}) {
    if (this.working) return this.working;
    if (fresh || this.phase === 'done') this.reset();
    const run = this.run;
    this.error = null;
    const job = (async () => {
      try {
        if (!this.pending.size) await this.count(run);
        if (run !== this.run) return;
        this.phase = 'sorting';
        await Promise.all(Array.from({ length: 4 }, () => this.sortSome(run)));
        if (run === this.run) this.phase = 'done';
      } catch (e) {
        if (run === this.run) { this.phase = 'stopped'; this.error = e.message; this.errorCode = e.code; }
      } finally { if (run === this.run) this.working = null; }
    })();
    this.working = job;
    return job;
  }

  async count(run) {
    this.phase = 'counting'; this.total = 0; this.age.clear();
    const t = this.now(), found = new Map();
    for (let i = 0; i < AGES.length; i++) {
      // Bands overlap by a second so no letter falls between them; the older band wins.
      const ids = await this.gmail.findIds({ before: t - AGES[i] * DAY + 1000, after: i + 1 < AGES.length ? t - AGES[i + 1] * DAY : undefined });
      if (run !== this.run) return;
      ids.forEach(id => found.set(id, AGES[i]));
      this.total = found.size;
    }
    this.age = found; this.pending = new Set(found.keys());
  }

  async sortSome(run) {
    while (run === this.run && this.phase === 'sorting' && this.pending.size) {
      const id = this.pick();
      this.pending.delete(id);
      try {
        const mail = await this.gmail.letter(id);
        if (run !== this.run) return;
        if (mail) await this.claim(mail, run); else this.total--;
      } catch (e) { if (run === this.run) { this.pending.add(id); this.phase = 'stopped'; } throw e; }
    }
  }
  /** A random letter, so the biggest senders tend to turn up first. */
  pick() {
    // Stepping through a Set is slow for far entries, so choose near the front of a shuffled list.
    if (!this.order?.length || this.orderRun !== this.run) {
      this.order = [...this.pending]; this.orderRun = this.run;
      for (let i = this.order.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [this.order[i], this.order[j]] = [this.order[j], this.order[i]]; }
    }
    while (this.order.length) { const id = this.order.pop(); if (this.pending.has(id)) return id; }
    return this.pending.values().next().value;
  }

  /** Puts this letter, and all others from its address, into the right crowd. */
  async claim(mail, run = this.run) {
    const address = mail.from.email.toLowerCase();
    if (!this.senders.has(address)) {
      const { key, name } = crowdIdentity(mail);
      if (!this.crowds.has(key)) this.crowds.set(key, { key, name, role: mail.role, addresses: new Set(), ids: new Set(), checked: null });
      this.crowds.get(key).addresses.add(address);
      this.senders.set(address, { key });
    }
    const sender = this.senders.get(address);
    this.move(mail.id, sender.key);
    if (!sender.listed && SAFE_ADDRESS.test(address)) {
      sender.listed = this.gmail.findIds({ from: address, before: this.now() - AGES[0] * DAY + 1000 });
      try {
        const ids = await sender.listed;
        if (run === this.run) for (const id of ids) if (this.pending.has(id)) this.move(id, sender.key);
      } catch (e) { sender.listed = null; throw e; }
    }
    return sender;
  }
  move(id, key) {
    this.pending.delete(id);
    this.crowds.get(this.home.get(id))?.ids.delete(id);
    this.home.set(id, key);
    const crowd = this.crowds.get(key);
    crowd.ids.add(id);
  }

  crowd(key) {
    const c = this.crowds.get(key);
    if (!c?.ids.size) throw problem('That crowd has already gone.', 'NOT_FOUND');
    return c;
  }

  /** Reads letters across the crowd, and moves out any that belong to somebody else. */
  async open(key) {
    const run = this.run;
    for (let round = 0; round < 6; round++) {
      const crowd = this.crowd(key), ids = [...crowd.ids], size = ids.length;
      const at = new Set([0, 1, 2, 3, ...Array.from({ length: 6 }, (_, i) => Math.floor((i + 1) * (size - 1) / 6))].filter(i => i < size));
      const mails = (await Promise.all([...at].map(i => this.gmail.letter(ids[i])))).filter(Boolean);
      if (run !== this.run) throw problem('The backlog was reloaded. Choose again.');
      const strays = mails.filter(m => !crowd.addresses.has(m.from.email.toLowerCase()));
      if (!strays.length) {
        // Only what is counted here can be archived, even if sorting finds more meanwhile.
        crowd.checked = new Set(ids);
        mails.sort((a, b) => b.date - a.date);
        return { key, name: crowd.name, role: crowd.role, count: size, addresses: [...crowd.addresses], ages: AGES.map(days => ({ days, count: this.older(crowd, days).length })),
          samples: mails.slice(0, 4).map(m => ({ id: m.id, subject: m.subject, date: m.date })), unsubscribe: mails.find(m => m.unsubscribe)?.unsubscribe ?? null };
      }
      for (const m of strays) {
        const address = m.from.email.toLowerCase(), sender = await this.claim(m, run);
        if (!SAFE_ADDRESS.test(address)) continue;
        for (const id of await this.gmail.findIds({ from: address, before: this.now() - AGES[0] * DAY + 1000 })) if (crowd.ids.has(id) && sender.key !== key) this.move(id, sender.key);
      }
    }
    throw problem('These letters come from too many addresses to clear safely. Use Gmail for this one.');
  }
  older(crowd, days) { return [...crowd.checked].filter(id => crowd.ids.has(id) && (this.age.get(id) ?? 0) >= days); }

  archive(key, days) {
    return this.enqueue(async () => {
      await this.ready;
      if (!AGES.includes(days)) throw problem('Choose how old the letters should be.');
      const crowd = this.crowd(key);
      if (!crowd.checked) throw problem('Open this crowd first, so its letters can be checked.');
      const ids = this.older(crowd, days);
      if (!ids.length) throw problem('No letters are that old.');
      const step = { name: crowd.name, ids: [] };
      this.steps.push(step);
      let done = 0;
      try {
        while (done < ids.length) {
          const lot = ids.slice(done, done + this.lot);
          this.moving = { done, total: ids.length };
          step.ids.push(...lot); // written down first, so undo can never miss a letter that moved
          await this.store.save(this.steps = this.steps.slice(-20));
          await this.gmail.archive(lot);
          lot.forEach(id => crowd.ids.delete(id));
          done += lot.length;
        }
      } catch (e) {
        if (['READ_ONLY', 'SIGNED_OUT'].includes(e.code) && !done) { this.steps.pop(); await this.store.save(this.steps); throw e; }
        throw Object.assign(problem(`${n(done)} of ${n(ids.length)} letters were archived, then it stopped. ${e.message}`, e.code), { cause: e });
      } finally { this.moving = null; }
      return { name: crowd.name, count: done };
    });
  }

  undo() {
    return this.enqueue(async () => {
      await this.ready;
      const step = this.steps.at(-1);
      if (!step) throw problem('Nothing to undo.');
      try { for (let i = 0; i < step.ids.length; i += this.lot) { this.moving = { done: i, total: step.ids.length }; await this.gmail.restore(step.ids.slice(i, i + this.lot)); } }
      finally { this.moving = null; }
      this.steps.pop();
      await this.store.save(this.steps);
      for (const id of step.ids) this.crowds.get(this.home.get(id))?.ids.add(id);
      return { name: step.name, count: step.ids.length };
    });
  }
  async forget() { this.reset(); this.steps = []; await this.store.save([]); }

  enqueue(job) { const run = this.queue.then(job); this.queue = run.catch(() => {}); return run; }
}

/** The same addresses for the real server and for the demo that has none. */
export const backlogRoutes = b => ({
  'GET /api/backlog': async () => { await b.ready; return b.snapshot(); },
  'POST /api/backlog/scan': async (_, body) => { b.scan({ fresh: body?.fresh === true }); return b.snapshot(); },
  'GET /api/backlog/crowd': q => b.open(q.get('key') ?? ''),
  'POST /api/backlog/archive': async (_, body) => ({ ...await b.archive(String(body?.key ?? ''), body?.days), backlog: b.snapshot() }),
  'POST /api/backlog/undo': async () => ({ ...await b.undo(), backlog: b.snapshot() }),
});
