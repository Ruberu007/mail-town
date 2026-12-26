import { createHash, randomBytes } from 'node:crypto';
import { chmod, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { GmailError } from './gmail.js';

const READ = 'https://www.googleapis.com/auth/gmail.readonly';
const MODIFY = 'https://www.googleapis.com/auth/gmail.modify';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const signedOut = () => new GmailError('Your Gmail sign-in has ended. Connect again.', 'SIGNED_OUT');

export class GoogleAuth {
  constructor({ dir, redirectUri, fetch = globalThis.fetch }) {
    Object.assign(this, { dir, redirectUri, fetch, pending: new Map(), now: Date.now });
  }

  async client() {
    let raw;
    try { raw = await readFile(join(this.dir, 'google-client.json'), 'utf8'); } catch { return null; }
    try { const c = JSON.parse(raw); return (c.installed ?? c.web)?.client_id ? (c.installed ?? c.web) : null; } catch { return null; }
  }
  async token() {
    try { return JSON.parse(await readFile(join(this.dir, 'token.json'), 'utf8')); } catch { return null; }
  }
  async save(token) {
    const file = join(this.dir, 'token.json');
    await writeFile(file, JSON.stringify(token), { mode: 0o600 });
    await chmod(file, 0o600);
  }
  async status() {
    const [client, token] = await Promise.all([this.client(), this.token()]);
    return { configured: Boolean(client), connected: Boolean(client && token), canArchive: Boolean(client && token?.scope?.split(' ').includes(MODIFY)) };
  }

  async start(write) {
    const client = await this.client();
    if (!client) throw new GmailError('Add data/google-client.json first. The README shows how.', 'NOT_SET_UP');
    const state = randomBytes(24).toString('base64url');
    const verifier = randomBytes(48).toString('base64url');
    this.pending.set(state, { verifier, expires: this.now() + 10 * 60_000 });
    return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: client.client_id, redirect_uri: this.redirectUri, response_type: 'code',
      scope: write ? MODIFY : READ, access_type: 'offline', prompt: 'consent', state,
      code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
    });
  }

  async finish(code, state) {
    const pending = this.pending.get(state);
    this.pending.delete(state);
    if (!pending || pending.expires < this.now()) throw new GmailError('That sign-in expired. Start again from Mail Town.', 'BAD_STATE');
    const got = await this.exchange({ grant_type: 'authorization_code', code, code_verifier: pending.verifier, redirect_uri: this.redirectUri });
    if (!/gmail\.(readonly|modify)/.test(got.scope ?? '')) throw new GmailError('Gmail access was not ticked on the Google page. Connect again and tick the box.', 'NO_SCOPE');
    await this.save({ access_token: got.access_token, refresh_token: got.refresh_token, scope: got.scope, expires: this.now() + got.expires_in * 1000 });
  }

  async getToken() {
    const token = await this.token();
    if (!token) throw signedOut();
    if (token.expires > this.now() + 60_000) return token.access_token;
    // Many letters load at once; they share one refresh.
    this.refreshing ??= this.refresh(token).finally(() => { this.refreshing = null; });
    return this.refreshing;
  }
  async refresh(token) {
    if (!token.refresh_token) { await this.disconnect(); throw signedOut(); }
    const got = await this.exchange({ grant_type: 'refresh_token', refresh_token: token.refresh_token });
    await this.save({ ...token, access_token: got.access_token, expires: this.now() + got.expires_in * 1000 });
    return got.access_token;
  }

  async exchange(fields) {
    const client = await this.client();
    if (!client) throw signedOut();
    let res;
    try {
      res = await this.fetch(TOKEN_URL, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: client.client_id, client_secret: client.client_secret ?? '', ...fields }), signal: AbortSignal.timeout(20_000) });
    } catch { throw new GmailError('Could not reach Google. Check your internet connection and try again.', 'OFFLINE'); }
    const body = await res.json().catch(() => ({}));
    if (res.ok) return body;
    if (body.error === 'invalid_grant') { if (fields.grant_type === 'refresh_token') await this.disconnect(); throw signedOut(); }
    throw new GmailError(`Google refused the sign-in (${body.error ?? res.status}).`, 'AUTH');
  }

  async disconnect() { await rm(join(this.dir, 'token.json'), { force: true }); }
}
