import { crowdIdentity, groupVisitors, movedRole, moveKeys } from '../../shared/visitors.js';

/** What is waiting, kept and undoable. No drawing in here. */
export class TownState {
  constructor({ api, storage, persist = true, onChange = () => {} }) {
    Object.assign(this, { api, storage, persist, onChange, mails: [], away: new Set(), kept: new Set(), cleared: 0, history: [], more: false, account: null, seen: new Set(), hidden: new Set(), moved: {}, profession: '', fresh: [] });
    this.queue = Promise.resolve();
  }

  /** Mail of a removed building stays out of sight, unless it is urgent. */
  get visitors() { return groupVisitors(this.mails.filter(m => m.urgent || !this.hidden.has(m.role)), new Set([...this.kept, ...this.away])); }
  get built() { return [...this.seen].filter(r => !this.hidden.has(r)); }
  get canUndo() { return this.history.length > 0; }
  keptMails(role) { return this.mails.filter(m => m.role === role && this.kept.has(m.id) && !this.away.has(m.id)); }

  async load(days) {
    await this.queue; // never read Gmail halfway through an archive
    const got = await this.api.mail(days);
    Object.assign(this, { mails: got.mails, more: got.more, account: got.account, away: new Set(), history: [] });
    this.key = `mail-town:${got.account}`;
    let saved = {};
    if (this.persist) try { saved = JSON.parse(this.storage.getItem(this.key)) ?? {}; } catch { /* start fresh */ }
    this.kept = new Set(Array.isArray(saved.kept) ? saved.kept : []);
    this.cleared = Number(saved.cleared) || 0;
    this.seen = new Set(Array.isArray(saved.seen) ? saved.seen : []);
    this.hidden = new Set(Array.isArray(saved.hidden) ? saved.hidden : []);
    this.moved = saved.moved && typeof saved.moved === 'object' ? saved.moved : {};
    this.profession = typeof saved.profession === 'string' ? saved.profession : '';
    this.sort();
    this.save();
    this.onChange();
  }

  /** Gives every letter its building, and builds the ones that are new. */
  sort() {
    for (const m of this.mails) { m.first ??= m.role; m.role = movedRole(crowdIdentity({ ...m, role: m.first }).key, this.moved, this.profession); }
    this.arrive(this.mails.map(m => m.role));
  }
  arrive(roles) { this.fresh = [...new Set(roles)].filter(r => !this.seen.has(r)); this.fresh.forEach(r => this.seen.add(r)); return this.fresh; }
  remove(role) { this.hidden.add(role); this.save(); this.onChange(); }
  bringBack(role) { this.hidden.delete(role); this.seen.add(role); this.save(); this.onChange(); }
  work(profession) { this.profession = profession; this.sort(); this.save(); this.onChange(); }
  /** key: a visitor's or crowd's own first key. Returns the company moved, if it was a whole one. */
  move(key, role) {
    const { own, domain, company } = moveKeys(key), whole = role === 'courier' && company;
    if (whole) for (const k of Object.keys(this.moved)) if (moveKeys('x|' + k).company === company) delete this.moved[k];
    this.moved[whole || own] = role;
    this.hidden.delete(role); this.sort(); this.save(); this.onChange();
    return whole ? domain : null;
  }
  keyOf(mail) { return crowdIdentity({ ...mail, role: mail.first ?? mail.role }).key; }

  keep(ids) {
    ids.forEach(i => this.kept.add(i));
    this.history.push({ type: 'keep', ids });
    this.changed(ids.length);
  }

  async archive(ids) {
    const step = { type: 'archive', ids };
    ids.forEach(i => this.away.add(i));
    this.history.push(step);
    this.changed(ids.length);
    step.done = this.enqueue(() => this.api.archive(ids));
    try { await step.done; }
    catch (e) {
      step.failed = true;
      const at = this.history.indexOf(step);
      if (at >= 0) {
        this.history.splice(at, 1);
        ids.forEach(i => this.away.delete(i));
        this.changed(-ids.length);
      }
      throw e;
    }
  }

  async undo() {
    const step = this.history.pop();
    if (!step) return null;
    const back = step.type === 'keep' ? this.kept : this.away;
    step.ids.forEach(i => back.delete(i));
    this.changed(-step.ids.length);
    if (step.type === 'keep') return step;
    try { await this.enqueue(() => (step.failed ? null : this.api.restore(step.ids))); }
    catch (e) {
      step.ids.forEach(i => this.away.add(i));
      this.history.push(step);
      this.changed(step.ids.length);
      throw e;
    }
    return step;
  }

  enqueue(job) {
    const run = this.queue.then(job);
    this.queue = run.catch(() => {});
    return run;
  }

  changed(delta) {
    this.cleared = Math.max(0, this.cleared + delta);
    this.save();
    this.onChange();
  }
  save() {
    if (this.persist && this.key) try { this.storage.setItem(this.key, JSON.stringify({ kept: [...this.kept].slice(-5000), cleared: this.cleared, seen: [...this.seen], hidden: [...this.hidden], moved: this.moved, profession: this.profession })); } catch { /* storage full or blocked */ }
  }
}
