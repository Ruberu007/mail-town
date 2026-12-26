import { classify, cleanText } from '../shared/classify.js';
import { hideSecrets } from './gmail.js';

const problem = (message, code) => Object.assign(new Error(message), { code, known: true });
const WHY = {
  server_not_connected: ['Gmail is not connected to your Claude account yet. In Claude, open Settings, then Connectors, and connect Gmail.', 'NO_GMAIL'],
  needs_reauth: ['Claude needs you to sign in to Gmail again. Open Settings, then Connectors, and reconnect Gmail.', 'NO_GMAIL'],
  selection_required: ['You have more than one Gmail connection in Claude. Choose one when Claude asks, then try again.', 'NO_GMAIL'],
  approval_required: ['Claude needs your permission for this. Try again and choose Allow.', 'NOT_ALLOWED'],
  blocked_by_policy: ['This Gmail action is not available for your Claude account.', 'NOT_ALLOWED'],
  rate_limited: ['Claude asked Mail Town to slow down. Wait a minute, then try again.', 'BUSY'],
  server_unavailable: ['Gmail did not answer. Try again in a moment.', 'OFFLINE'],
};
WHY.server_not_found = WHY.server_not_connected; WHY.consent_required = WHY.not_in_manifest = WHY.cancelled = WHY.approval_required;

/** Mail Town's Gmail, through the reader's own connection in Claude. A letter here is a whole conversation. */
export class ConnectorGmail {
  constructor({ mcp, server = 'Gmail', now = Date.now, wait = ms => new Promise(r => setTimeout(r, ms)) }) { Object.assign(this, { mcp, server, now, wait, texts: new Map(), account: null }); }

  async read(input) {
    for (let again = false; ; again = true) {
      try { return (await this.mcp.callTool(this.server, 'search_threads', input, { cache: false })).payload ?? {}; }
      catch (e) {
        if (e?.retryable && !again) { await this.wait(Math.min(60_000, e.retryAfterMs ?? 1500)); continue; }
        throw this.explain(e);
      }
    }
  }
  // A failed write may still have happened, so it is never repeated by itself.
  async write(tool, threadId) {
    try { await this.mcp.callTool(this.server, tool, { threadId, labelIds: ['INBOX'] }, { cache: false }); }
    catch (e) { throw this.explain(e); }
  }
  explain(e) { if (e?.known) return e; const [text, code] = WHY[e?.code] ?? ['Gmail could not do that just now. Try again in a moment.', 'GMAIL']; return problem(text, code); }

  toMail(thread) {
    const all = [...(thread.messages ?? [])].sort((a, b) => Number(b.internalDate ?? 0) - Number(a.internalDate ?? 0));
    const m = all.find(x => !x.labelIds?.includes('SENT')) ?? all[0];
    if (!m || !thread.id) return null;
    const email = String(m.sender ?? ''), url = String(thread.viewUrl ?? m.viewUrl ?? '');
    try { this.account ??= new URL(url).searchParams.get('authuser'); } catch { /* no address to show */ }
    const mail = {
      id: thread.id, threadId: thread.id,
      from: { name: cleanText(m.addressDisplayNames?.find(n => n.emailAddress?.toLowerCase() === email.toLowerCase())?.displayName ?? ''), email },
      subject: cleanText(m.subject) || '(no subject)', snippet: cleanText(m.snippet), date: Number(m.internalDate) || Date.parse(m.date) || 0,
      labels: m.labelIds ?? [], unsubscribe: null, gmailUrl: url.startsWith('https://mail.google.com/') ? url : null,
    };
    Object.assign(mail, classify(mail));
    if (mail.secret) this.texts.set(mail.id, `${mail.subject}\n${mail.snippet}`);
    return hideSecrets(mail);
  }
  async list(query, token) {
    const got = await this.read({ query, pageSize: 50, view: 'THREAD_VIEW_MINIMAL', ...(token && { pageToken: token }) });
    return { mails: (got.threads ?? []).map(t => this.toMail(t)).filter(Boolean), next: got.nextPageToken ?? null };
  }

  async listDaily(days) {
    const q = `in:inbox newer_than:${days}d`, one = await this.list(q), two = one.next ? await this.list(q, one.next) : { mails: [], next: null };
    return { account: this.account ?? 'Your Gmail', mails: [...new Map([...one.mails, ...two.mails].map(m => [m.id, m])).values()], more: Boolean(two.next) };
  }
  async receiptsThisMonth() {
    const d = new Date(this.now()), q = `from:noreply@uber.com after:${Math.floor(new Date(d.getFullYear(), d.getMonth(), 1) / 1000)}`, out = [];
    for (let token = null, i = 0; i < 6; i++) { const page = await this.list(q, token); out.push(...page.mails); token = page.next; if (!token) break; }
    return out.filter(m => m.role === 'driver');
  }
  page(token) { return this.list('in:inbox -is:starred older_than:7d', token); }
  reveal(id) { const text = this.texts.get(id); if (!text) throw problem('That letter is no longer here.', 'NOT_FOUND'); return text; }

  async each(tool, ids) {
    const queue = [...ids]; let failed = null;
    await Promise.all(Array.from({ length: Math.min(3, ids.length) }, async () => { while (queue.length && !failed) { try { await this.write(tool, queue.shift()); } catch (e) { failed ??= e; } } }));
    if (failed) throw failed;
  }
  archive(ids) { return this.each('unlabel_thread', ids); }
  restore(ids) { return this.each('label_thread', ids); }
}
