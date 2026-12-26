import { AGES, Backlog } from './backlog.js';

const DAY = 86400e3;
/**
 * The backlog for a mailbox that is read page by page, sender included. It stops every `chunk`
 * letters and carries on when asked, because a big inbox would take very long in one go.
 */
export class PagedBacklog extends Backlog {
  constructor(options) { super({ ...options, gmail: { findIds: async () => [], ...options.gmail } }); this.chunk = options.chunk ?? 1000; this.lot = 10; }
  reset() { super.reset(); this.mails = new Map(); this.token = null; this.gmail.letter = async id => this.mails.get(id) ?? null; }
  snapshot() { return { ...super.snapshot(), paged: true }; }

  scan({ fresh = false } = {}) {
    if (this.working) return this.working;
    if (fresh || this.phase === 'done') this.reset();
    const run = this.run, stop = this.total + this.chunk;
    this.error = null; this.phase = 'sorting';
    this.working = (async () => {
      try {
        do {
          const page = await this.gmail.page(this.token);
          if (run !== this.run) return;
          for (const mail of page.mails) {
            if (this.mails.has(mail.id)) continue;
            this.mails.set(mail.id, mail); this.total++;
            this.age.set(mail.id, AGES.findLast(d => this.now() - mail.date >= d * DAY) ?? AGES[0]);
            await this.claim(mail, run);
          }
          this.token = page.next;
        } while (this.token && this.total < stop);
        if (run === this.run) this.phase = this.token ? 'paused' : 'done';
      } catch (e) { if (run === this.run) { this.phase = 'stopped'; this.error = e.message; this.errorCode = e.code; } }
      finally { if (run === this.run) this.working = null; }
    })();
    return this.working;
  }
}
