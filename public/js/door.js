import { $, el, fill, link, toast } from './ui.js';

const PASS = 'mail-town:pass', LOCKS = [[15, 'After 15 minutes away'], [60, 'After 1 hour away'], [240, 'After 4 hours away'], [0, 'Only when Mail Town stops']];
const pass = { get: () => { try { return sessionStorage.getItem(PASS) ?? ''; } catch { return pass.kept ?? ''; } }, set: v => { pass.kept = v; try { v ? sessionStorage.setItem(PASS, v) : sessionStorage.removeItem(PASS); } catch { /* kept in memory */ } } };

/** The way into a town on your own computer: its key, your Google key, and your Gmails. */
export class Door {
  /** request(path, body) talks to the town. open(status) shows the chosen Gmail. shut() hides all mail. */
  constructor({ request, open, shut, leave }) { Object.assign(this, { request, open, shut, leave, status: {} }); }
  get pass() { return pass.get(); }

  show(title, ...kids) { const d = $('dialog'); fill(d, el('h2', { id: 'dialog-title', textContent: title }), ...kids.filter(Boolean)); if (!d.open) d.showModal(); d.querySelector('input:not([type=file]), button.main')?.focus(); }
  close() { $('dialog').close(); }
  form(button, act, ...kids) {
    const note = el('p', { className: 'wrong' }), go = el('button', { className: 'main', textContent: button }); note.setAttribute('role', 'alert');
    const f = el('form', { onsubmit: async e => { e.preventDefault(); if (go.disabled) return; go.disabled = true; note.textContent = ''; try { await act(new FormData(f)); } catch (x) { note.textContent = x.message; } go.disabled = false; } }, ...kids, note, el('div', { className: 'row' }, go, el('button', { type: 'button', textContent: 'Not now', onclick: () => this.close() })));
    return f;
  }
  field(name, label, auto) { return el('label', { className: 'job' }, el('b', { textContent: label }), el('input', { type: 'password', name, required: true, autocomplete: auto })); }

  /** Looks at how far in we are, and shows the next step. */
  async enter({ ask = true } = {}) {
    this.status = await this.request('/api/status');
    const s = this.status;
    if (s.gate === 'open' && s.connected) { if ($('dialog').open) this.close(); return this.open(s); }
    if (!ask) return;
    if (s.gate === 'new') return this.askNew();
    if (s.gate === 'locked') return this.askKey();
    if (s.gate === 'changed') return this.askTrust();
    if (!s.ready) return this.askGoogle();
    return this.list();
  }
  async inside(answer) { pass.set(answer.pass); await this.enter(); }

  askNew() {
    this.show('Choose your town key', el('p', { textContent: 'Your Gmail sign-ins are locked in an encrypted vault on this computer. Only this key opens it.' }), el('p', { className: 'fine', textContent: 'Use a few random words that you use nowhere else. It cannot be recovered: if you forget it, you sign in to your Gmails again. Your mail is not affected.' }),
      this.form('Make my vault', async f => { if (f.get('key') !== f.get('again')) throw new Error('The two keys are not the same.'); await this.inside(await this.request('/api/vault/create', { key: f.get('key') })); }, this.field('key', 'Town key, at least 10 characters', 'new-password'), this.field('again', 'The same key again', 'new-password')));
  }
  askKey() {
    this.show('Your town is locked', el('p', { textContent: 'Enter your town key to open it.' }), this.form('Open the town', async f => this.inside(await this.request('/api/vault/unlock', { key: f.get('key') })), this.field('key', 'Town key', 'current-password')));
  }
  askTrust() {
    const files = this.status.changed;
    this.show('The town’s files have changed', el('p', { textContent: 'Some of the files Mail Town is made of are different from last time. That is normal if you just updated it. If you did not, stop here: somebody may have changed your copy.' }),
      el('details', {}, el('summary', { textContent: `${files.length}${files.length === 40 ? ' or more' : ''} changed files` }), el('ul', { className: 'files' }, ...files.map(f => el('li', { textContent: f })))),
      el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Keep it locked', onclick: () => this.lock() }), el('button', { textContent: 'I updated it myself', onclick: async () => { await this.request('/api/vault/trust', {}); this.enter(); } })));
  }
  askGoogle() {
    const step = (...k) => el('li', {}, ...k), at = p => 'https://console.cloud.google.com/' + p;
    this.show('Your Google key, once', el('p', { textContent: 'Google wants every program that reads mail to have its own key. You make it once, it is free, and then you can add as many Gmails as you like.' }),
      el('ol', { className: 'howto' }, step(link('New project', null, at('projectcreate')), ' Name it Mail Town.'), step(link('Gmail API', null, at('apis/library/gmail.googleapis.com')), ' Press Enable.'), step(link('App details', null, at('auth/overview')), ' Get started, and choose External.'), step(link('Test users', null, at('auth/audience')), ' Add every Gmail you want in the town.'), step(link('Key', null, at('auth/clients')), ' Create a client of type Desktop app and download its JSON file.')),
      this.form('Use this key', async f => { const file = f.get('file'); let key; try { key = JSON.parse(await file.text()); } catch { throw new Error('Choose the JSON file you downloaded from Google.'); } await this.request('/api/google-key', key); toast('Your Google key is in the vault. You can delete the downloaded file.'); await this.enter(); }, el('label', { className: 'job' }, el('b', { textContent: 'The file from Google' }), el('input', { type: 'file', name: 'file', accept: '.json,application/json', required: true }))));
  }
  async signIn(options) { await this.leave(); location.href = (await this.request('/api/accounts/add', options)).url; }

  /** Your Gmails: open, add, remove, and the locks. */
  async list(message) {
    const s = this.status = await this.request('/api/status'); if (s.gate !== 'open') return this.enter();
    const act = fn => async () => { try { await fn(); } catch (e) { toast(e.message, true); } };
    const lockAfter = el('select', { id: 'lock-after', onchange: act(async () => { await this.request('/api/vault/lock-after', { minutes: Number(lockAfter.value) }); }) }, ...LOCKS.map(([v, t]) => el('option', { value: v, textContent: t }))); lockAfter.value = s.lockAfter;
    this.show('Your Gmails', message && el('p', { textContent: message }), !s.accounts.length && el('p', { textContent: 'No Gmail is saved yet. You sign in on Google’s own page, so Mail Town never sees your password.' }),
      el('ul', { className: 'places' }, ...s.accounts.map(a => el('li', {}, el('div', {}, el('b', { textContent: a.email }), el('span', { textContent: `${a.email === s.current ? 'Open now. ' : ''}${a.canArchive ? 'Can read and archive' : 'Can only read'}` })), el('div', { className: 'pair' }, a.email !== s.current && el('button', { textContent: 'Open', onclick: act(() => this.change(a.email)) }), el('button', { className: 'quiet', textContent: 'Remove', onclick: () => this.askRemove(a.email) }))))),
      el('div', { className: 'row' }, el('button', { className: s.accounts.length ? '' : 'main', textContent: s.accounts.length ? 'Add another Gmail' : 'Sign in with Google', onclick: act(() => this.signIn({})) })),
      el('label', { className: 'job' }, el('b', { textContent: 'Lock by itself' }), lockAfter),
      el('div', { className: 'row' }, el('button', { className: s.accounts.length ? 'main' : '', textContent: 'Done', onclick: () => this.close() }), el('button', { textContent: 'Lock now', onclick: () => this.lock() }), el('button', { className: 'quiet', textContent: 'Change town key', onclick: () => this.askRekey() })));
  }
  async change(email) { await this.leave(); this.status = await this.request('/api/accounts/open', { email }); await this.enter(); toast(`Now open: ${email}`); }
  askRemove(email) {
    this.show(`Remove ${email}?`, el('p', { textContent: 'Its sign-in, its town and its undo steps are erased from the vault, and Mail Town’s permission is taken back at Google. Nothing in that Gmail changes.' }),
      el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Remove this Gmail', onclick: async () => { try { await this.leave(); const r = await this.request('/api/accounts/remove', { email }); if (!r.revoked) toast('Removed here. Google could not be reached, so also remove Mail Town under “Third-party connections” in your Google account.', true); const s = await this.request('/api/status'); if (s.connected) await this.open(s); else this.shut(); await this.list(); } catch (e) { toast(e.message, true); } } }), el('button', { textContent: 'Keep it', onclick: () => this.list() })));
  }
  askRekey() {
    this.show('Change your town key', this.form('Change it', async f => { if (f.get('key') !== f.get('again')) throw new Error('The two new keys are not the same.'); await this.request('/api/vault/key', { old: f.get('old'), key: f.get('key') }); this.close(); toast('Your town key is changed'); }, this.field('old', 'Town key now', 'current-password'), this.field('key', 'New town key', 'new-password'), this.field('again', 'The same new key again', 'new-password')));
  }
  async lock() { await this.leave().catch(() => {}); try { await this.request('/api/vault/lock', {}); } catch { /* locked already */ } this.locked(); }
  /** The town locked itself, or somebody pressed Lock: take all mail off the screen. */
  locked() { pass.set(''); this.shut(); this.askKey(); }
}
