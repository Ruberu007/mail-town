import { createHash, randomBytes } from 'node:crypto';
import { GmailError } from './gmail.js';

const READ = 'https://www.googleapis.com/auth/gmail.readonly', MODIFY = 'https://www.googleapis.com/auth/gmail.modify';
const GOOGLE = 'https://oauth2.googleapis.com/', PROFILE = 'https://gmail.googleapis.com/gmail/v1/users/me/profile';
const signedOut = () => new GmailError('Google ended this sign-in. Sign in to this Gmail again.', 'SIGNED_OUT');

/** Google sign-in for any number of Gmails. Everything it keeps is inside the vault. */
export class GoogleAuth {
  constructor({ vault, redirectUri, fetch = globalThis.fetch }) { Object.assign(this, { vault, redirectUri, fetch, pending: new Map(), refreshing: new Map(), now: Date.now }); }
  get data() { if (!this.vault.open) throw new GmailError('The town is locked.', 'LOCKED'); return this.vault.data; }
  /** Vaults from before had one key for every Gmail. */
  settle() {
    const d = this.data, old = d.client; d.clients ??= {};
    if (old && typeof old === 'object') { d.clients[old.id] = old; d.client = old.id; for (const a of Object.values(d.accounts)) a.client ??= old.id; }
  }
  /** The Google keys, and which Gmails use each. */
  keys() { return Object.values(this.data.clients).map(c => ({ id: c.id, project: c.project ?? null, last: c.id === this.data.client, used: Object.entries(this.data.accounts).filter(([, a]) => a.client === c.id).map(([email]) => email) })); }
  accounts() { return Object.entries(this.data.accounts).map(([email, a]) => ({ email, canArchive: a.scope.split(' ').includes(MODIFY), signedOut: !a.refresh })).sort((a, b) => a.email.localeCompare(b.email)); }

  /** The key file from Google Cloud, handed over in the page and kept only in the vault. */
  async setClient(file) {
    const c = file?.installed;
    if (file?.web) throw new GmailError('That key is of type “Web application”. In Google, create one of type “Desktop app”.', 'BAD_INPUT');
    if (typeof c?.client_id !== 'string' || !/^[\w.-]+\.apps\.googleusercontent\.com$/.test(c.client_id) || typeof c.client_secret !== 'string' || c.client_secret.length > 200) throw new GmailError('That is not the key file from Google. Choose the JSON file you downloaded.', 'BAD_INPUT');
    const project = /^[a-z][a-z0-9-]{4,40}$/.test(c.project_id ?? '') ? c.project_id : null;
    this.data.clients[c.client_id] = { id: c.client_id, secret: c.client_secret, project }; this.data.client = c.client_id; await this.vault.save();
  }

  /** Each Gmail signs in with the key it was added with. A new one uses the key chosen last. */
  start({ write = false, email = '', key = '' } = {}) {
    if (!email && key) { if (!Object.hasOwn(this.data.clients, key)) throw new GmailError('That key is not here any more.', 'BAD_INPUT'); this.data.client = key; }
    const client = this.data.clients[this.data.accounts[email]?.client ?? this.data.client];
    if (!client) throw new GmailError('Add your Google key first.', 'NOT_SET_UP');
    for (const [s, p] of this.pending) if (p.expires < this.now()) this.pending.delete(s);
    const state = randomBytes(32).toString('base64url'), verifier = randomBytes(48).toString('base64url');
    this.pending.set(state, { client: client.id, verifier, expires: this.now() + 10 * 60_000 });
    return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: client.id, redirect_uri: this.redirectUri, response_type: 'code', scope: write ? MODIFY : READ, access_type: 'offline', prompt: email ? 'consent' : 'consent select_account', state,
      code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', ...(email && { login_hint: email }),
    });
  }
  async finish(code, state) {
    const p = this.pending.get(state); this.pending.delete(state);
    if (!p || p.expires < this.now()) throw new GmailError('That sign-in expired. Start again from Mail Town.', 'BAD_STATE');
    const got = await this.post('token', p.client, { grant_type: 'authorization_code', code, code_verifier: p.verifier, redirect_uri: this.redirectUri });
    if (!/gmail\.(readonly|modify)/.test(got.scope ?? '') || !got.refresh_token) throw new GmailError('Gmail access was not ticked on the Google page.', 'NO_SCOPE');
    let res; try { res = await this.fetch(PROFILE, { headers: { authorization: `Bearer ${got.access_token}` }, redirect: 'error', signal: AbortSignal.timeout(20_000) }); } catch { throw new GmailError('Could not reach Gmail.', 'OFFLINE'); }
    const body = await res.text(); if (!res.ok) throw new GmailError(/accessNotConfigured|SERVICE_DISABLED/.test(body) ? 'The Gmail API is not switched on.' : 'Gmail did not answer.', /accessNotConfigured|SERVICE_DISABLED/.test(body) ? 'API_OFF' : 'GMAIL');
    const email = String(JSON.parse(body).emailAddress).toLowerCase();
    this.data.accounts[email] = { client: p.client, access: got.access_token, refresh: got.refresh_token, scope: got.scope, expires: this.now() + got.expires_in * 1000 };
    this.data.current = email; await this.vault.save();
    return email;
  }

  async getToken(email) {
    const a = this.data.accounts[email]; if (!a?.refresh) throw signedOut();
    if (a.expires > this.now() + 60_000) return a.access;
    if (!this.refreshing.has(email)) this.refreshing.set(email, this.refresh(email).finally(() => this.refreshing.delete(email)));
    return this.refreshing.get(email);
  }
  async refresh(email) {
    const a = this.data.accounts[email];
    try {
      const got = await this.post('token', a.client, { grant_type: 'refresh_token', refresh_token: a.refresh });
      Object.assign(a, { access: got.access_token, expires: this.now() + got.expires_in * 1000 }); await this.vault.save(); return a.access;
    } catch (e) { if (e.code === 'SIGNED_OUT' && this.vault.open) { a.refresh = a.access = null; a.expires = 0; await this.vault.save(); } throw e; }
  }
  /** Forgets a Gmail here and takes the permission back at Google. */
  async remove(email) {
    const a = this.data.accounts[email]; if (!a) return { revoked: true };
    let revoked = !a.refresh; if (a.refresh) try { await this.post('revoke', null, { token: a.refresh }); revoked = true; } catch { /* told to the reader */ }
    delete this.data.accounts[email]; delete this.data.prefs[email]; delete this.data.undo[email];
    if (this.data.current === email) this.data.current = Object.keys(this.data.accounts)[0] ?? null;
    await this.vault.save(); return { revoked };
  }
  async post(path, key, fields) {
    const client = key && this.data.clients[key]; if (key && !client) throw signedOut();
    let res;
    try { res = await this.fetch(GOOGLE + path, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, redirect: 'error', body: new URLSearchParams({ ...(client && { client_id: client.id, client_secret: client.secret }), ...fields }), signal: AbortSignal.timeout(20_000) }); }
    catch { throw new GmailError('Could not reach Google. Check your internet connection and try again.', 'OFFLINE'); }
    const body = await res.json().catch(() => ({}));
    if (res.ok) return body;
    if (body.error === 'invalid_grant' || body.error === 'invalid_token') throw signedOut();
    if (body.error === 'invalid_client') throw new GmailError('Google does not know this key any more. Add the key file again.', 'NOT_SET_UP');
    throw new GmailError(`Google refused the sign-in (${String(body.error ?? res.status).slice(0, 40)}).`, 'AUTH');
  }
}
