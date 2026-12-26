import { groupVisitors } from '../../shared/visitors.js';

/** What is waiting, kept and undoable. No drawing in here. */
export class TownState {
  constructor({ api, storage, persist = true, onChange = () => {} }) {
    Object.assign(this, { api, storage, persist, onChange, mails: [], away: new Set(), kept: new Set(), cleared: 0, history: [], more: false, account: null });
    this.queue = Promise.resolve();
  }

  get visitors() { return groupVisitors(this.mails, new Set([...this.kept, ...this.away])); }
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
    this.onChange();
  }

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
    if (this.persist) try { this.storage.setItem(this.key, JSON.stringify({ kept: [...this.kept].slice(-5000), cleared: this.cleared })); } catch { /* storage full or blocked */ }
    this.onChange();
  }
}
