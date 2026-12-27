import { GmailClient, GmailError } from '../src/gmail.js';

const READ = 'https://www.googleapis.com/auth/gmail.readonly', MODIFY = 'https://www.googleapis.com/auth/gmail.modify';
const HOSTS = new Set(['gmail.googleapis.com', 'oauth2.googleapis.com']);
export const CLIENT = /^[\w-]+\.apps\.googleusercontent\.com$/;
const random = () => { const b = crypto.getRandomValues(new Uint8Array(32)); return btoa(String.fromCharCode(...b)).replace(/[+/=]/g, c => ({ '+': '-', '/': '_', '=': '' })[c]); };

/** Google sign-in for a page without a server. Access is held in memory, for this tab only. */
export class Google {
  constructor({ clientId, redirect, fetch, now = Date.now }) {
    Object.assign(this, { clientId, redirect, now, pending: new Map(), access: new Map() });
    // The only way out: two Google hosts, encrypted, without cookies or our address.
    this.fetch = async (url, o = {}) => { const u = new URL(url); if (u.protocol !== 'https:' || !HOSTS.has(u.hostname) || u.port || u.username) throw new Error('Blocked: Mail Town only talks to Google.'); return fetch(u.href, { ...o, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error' }); };
  }
  /** Where to send the sign-in window. */
  begin({ email = '', write = false } = {}) {
    this.pending.clear(); const state = random(); this.pending.set(state, this.now() + 10 * 60_000);
    return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: this.clientId, redirect_uri: this.redirect, response_type: 'token', scope: write ? MODIFY : READ, state, ...(email ? { login_hint: email } : { prompt: 'select_account' }) });
  }
  mine(answer) { return this.pending.has(new URLSearchParams(answer).get('state')); }
  /** Takes Google's answer, and says whose Gmail it opened. */
  async finish(answer) {
    const a = new URLSearchParams(answer), until = this.pending.get(a.get('state')); this.pending.delete(a.get('state'));
    if (!until || until < this.now()) throw new GmailError('That sign-in expired. Please start again.', 'BAD_STATE');
    if (a.get('error')) throw new GmailError(a.get('error') === 'access_denied' ? 'Google sign-in was cancelled, or this Gmail is not among your test users.' : `Google refused the sign-in (${a.get('error').slice(0, 60)}).`, 'AUTH');
    const token = a.get('access_token'), scope = a.get('scope') ?? '';
    if (!token || !(scope.includes(READ) || scope.includes(MODIFY))) throw new GmailError('Gmail access was not ticked on the Google page. Sign in again and tick the box.', 'NO_SCOPE');
    const email = (await new GmailClient({ getToken: () => token, fetch: this.fetch }).account()).toLowerCase();
    this.access.set(email, { token, write: scope.includes(MODIFY), until: this.now() + (Number(a.get('expires_in')) || 3600) * 1000 });
    return email;
  }
  /** Milliseconds of access left. */
  left(email) { return Math.max(0, (this.access.get(email)?.until ?? 0) - this.now()); }
  canArchive(email) { return Boolean(this.access.get(email)?.write); }
  token(email) { if (this.left(email) < 5_000) { this.access.delete(email); throw new GmailError('Google’s hour is over. Press Continue to go on.', 'SIGNED_OUT'); } return this.access.get(email).token; }
  client(email) { return new GmailClient({ getToken: () => this.token(email), fetch: this.fetch }); }
  forget(email) { this.access.delete(email); }
  /** Takes the permission back at Google. Its answer cannot be read from a page, so this only says whether it was sent. */
  async revoke(email) {
    if (!this.left(email)) return false; const { token } = this.access.get(email); this.access.delete(email);
    try { await this.fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', mode: 'no-cors', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token }) }); return true; } catch { return false; }
  }
}
