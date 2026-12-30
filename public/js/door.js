import { $, el, fill, link, toast } from './ui.js';

// Google's one-page setup: a key for the Gmail that makes it, without a warning page or a weekly sign-in.
const PERSONAL = 'https://console.cloud.google.com/auth/overview/personal?apis=ws&clientType=desktop';
const PASS = 'mail-town:pass', HOME = 'mail-town:home', LOCKS = [[15, 'After 15 minutes away'], [60, 'After 1 hour away'], [240, 'After 4 hours away'], [0, 'Only when Mail Town stops']];
const pass = { get: () => { try { return sessionStorage.getItem(PASS) ?? ''; } catch { return pass.kept ?? ''; } }, set: v => { pass.kept = v; try { v ? sessionStorage.setItem(PASS, v) : sessionStorage.removeItem(PASS); } catch { /* kept in memory */ } } };

/** Shows that this browser was opened by the town's own program. It is worth nothing once that program stops. */
const home = { get: () => { try { return localStorage.getItem(HOME) ?? ''; } catch { return home.kept ?? ''; } }, set: v => { home.kept = v; try { localStorage.setItem(HOME, v); } catch { /* kept in memory */ } } };
/** The way into a town on your own computer: its key, your Google key, and your Gmails. */
export class Door {
  /** request(path, body) talks to the town. open(status) shows the chosen Gmail. shut() hides all mail. */
  constructor({ request, open, shut, leave }) { Object.assign(this, { request, open, shut, leave, status: {} }); }
  get pass() { return pass.get(); }
  get home() { return home.get(); }
  /** The program opens its page with a code that works once. It is taken out of the address at once. */
  async arrive() {
    const code = location.hash.match(/^#open=([0-9a-f]+)$/)?.[1]; if (!code) return;
    history.replaceState(null, '', location.pathname + location.search);
    try { home.set((await this.request('/api/home', { code })).home); } catch { /* an old address: the other ways in still work */ }
  }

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
    if (s.gate === 'new') return s.home ? this.makeOwn() : this.askNew();
    if (s.gate === 'locked') return s.auto ? this.openOwn() : this.askKey();
    if (s.gate === 'changed') return this.askTrust();
    if (!s.ready || !s.accounts.length) return this.askGoogle();
    return this.list();
  }
  async inside(answer) { pass.set(answer.pass); await this.enter(); }

  /** The usual way: the town makes its own key and the computer remembers it. */
  async makeOwn() {
    let answer; try { answer = await this.request('/api/vault/create', { auto: true }); } catch (e) { if (e.code === 'NO_KEYCHAIN') return this.askNew(); throw e; }
    await this.inside(answer);
  }
  async openOwn() {
    if (!this.status.home) return this.show('Open Mail Town from its launcher', el('p', { textContent: 'Your town opens by itself only in a window that Mail Town opened. Close this page and the small Mail Town window, then open Mail Town again.' }), el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Close', onclick: () => this.close() })));
    let answer; try { answer = await this.request('/api/vault/unlock', { auto: true }); } catch (e) { if (e.code === 'NO_KEYCHAIN' || e.code === 'WRONG_KEY') return this.askFresh(true); throw e; }
    await this.inside(answer);
  }
  /** The key is lost, by the reader or by the computer. */
  askFresh(gone = false) {
    this.show(gone ? 'This computer has no key for your town' : 'Start with a new vault?', gone && el('p', { textContent: 'That happens when the folder comes from another computer, or when the password store did not answer. You can try again first.' }),
      el('p', { textContent: 'A new vault means you sign in to your Gmails again, and buildings and kept letters start fresh. Your mail is not affected. The old vault stays in the data folder.' }),
      el('div', { className: 'row' }, gone && el('button', { className: 'main', textContent: 'Try again', onclick: () => this.enter().catch(e => toast(e.message, true)) }),
        el('button', { className: gone ? '' : 'main', textContent: 'Start with a new vault', onclick: async () => { try { await this.request('/api/vault/fresh', {}); await this.enter(); } catch (e) { toast(e.message, true); } } }), el('button', { className: 'quiet', textContent: 'Not now', onclick: () => this.close() })));
  }
  askNew() {
    this.show('Choose your town key', el('p', { textContent: 'Your Gmail sign-ins are locked in an encrypted vault on this computer. Only this key opens it.' }), el('p', { className: 'fine', textContent: 'Use a few random words that you use nowhere else. It cannot be recovered: if you forget it, you sign in to your Gmails again. Your mail is not affected.' }),
      this.form('Make my vault', async f => { if (f.get('key') !== f.get('again')) throw new Error('The two keys are not the same.'); await this.inside(await this.request('/api/vault/create', { key: f.get('key') })); }, this.field('key', 'Town key, at least 10 characters', 'new-password'), this.field('again', 'The same key again', 'new-password')));
  }
  askKey() {
    this.show('Your town is locked', el('p', { textContent: 'Enter your town key to open it.' }), this.form('Open the town', async f => this.inside(await this.request('/api/vault/unlock', { key: f.get('key') })), this.field('key', 'Town key', 'current-password')),
      el('div', { className: 'row' }, el('button', { className: 'quiet', textContent: 'I forgot my town key', onclick: () => this.askFresh() })));
  }
  askTrust() {
    const files = this.status.changed;
    this.show('The town’s files have changed', el('p', { textContent: 'Some of the files Mail Town is made of are different from last time. That is normal if you just updated it. If you did not, stop here: somebody may have changed your copy.' }),
      el('details', {}, el('summary', { textContent: `${files.length}${files.length === 40 ? ' or more' : ''} changed files` }), el('ul', { className: 'files' }, ...files.map(f => el('li', { textContent: f })))),
      el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Keep it locked', onclick: () => this.lock() }), el('button', { textContent: 'I updated it myself', onclick: async () => { await this.request('/api/vault/trust', {}); this.enter(); } })));
  }
  /** One page at Google makes the key. The town sees the file arrive and goes on by itself. */
  askGoogle(message) {
    const step = (...k) => el('li', {}, ...k), b = t => el('b', { textContent: t }), { keys = [], accounts = [] } = this.status;
    const page = link('Open Google’s page', null, PERSONAL, 'main'), told = el('p', { className: 'told' }), title = document.title; told.setAttribute('role', 'status');
    const go = async options => { this.stopWaiting(); await this.signIn(options); };
    const use = async key => { await this.request('/api/google-key', key); await go({}); };
    page.addEventListener('click', () => { told.textContent = 'Waiting for the file from Google…'; this.wait(told, title, go); });
    this.show(accounts.length ? 'Add another Gmail' : 'Connect your Gmail', message && el('p', { className: 'wrong', textContent: message }),
      el('p', { textContent: 'Google gives each Gmail its own free key. You make it on one page, once, and Mail Town does the rest.' }),
      el('ol', { className: 'howto' }, step('Open Google’s page and choose the Gmail you want in the town.'), step('Keep ', b('Desktop app'), ', tick the terms and press ', b('Continue'), '.'), step('Press ', b('Download JSON'), ', then come back here.')),
      el('div', { className: 'row' }, page, el('button', { textContent: 'Not now', onclick: () => this.close() })), told,
      el('p', { className: 'fine', textContent: 'While it waits, Mail Town looks in your Downloads folder for this one file. It opens nothing else there.' }),
      el('details', { id: 'by-hand' }, el('summary', { textContent: 'The file does not arrive?' }), el('p', { textContent: 'Choose it yourself. Its name starts with client_secret.' }),
        this.form('Use this file', async f => { let key; try { key = JSON.parse(await f.get('file').text()); } catch { throw new Error('Choose the JSON file you downloaded from Google.'); } await use(key); }, el('label', { className: 'job' }, b('The file from Google'), el('input', { type: 'file', name: 'file', accept: '.json,application/json', required: true })))),
      keys.length && el('details', {}, el('summary', { textContent: 'Use a key you made before' }), el('p', { textContent: 'This works only if that Google project lets the other Gmail in, as a test user. A key from Google’s Personal page works for one Gmail only.' }),
        el('div', { className: 'row' }, ...keys.map(k => el('button', { textContent: k.used.length ? `The key of ${k.used.join(', ')}` : k.project ?? 'The saved key', onclick: () => go({ key: k.id }).catch(e => toast(e.message, true)) })))));
  }
  async wait(told, title, go) {
    this.stopWaiting(); const turn = this.waiting = {}, over = () => this.waiting !== turn || !told.isConnected || !$('dialog').open;
    this.stopWaiting = () => { this.waiting = null; document.title = title; this.stopWaiting = () => {}; };
    try {
      await this.request('/api/google-key/wait', {});
      for (;;) {
        await new Promise(r => setTimeout(r, 1500)); if (over()) return;
        const got = await this.request('/api/google-key/look', {}); if (over()) return;
        if (got.found) break;
        if (got.blocked || got.stopped) { this.stopWaiting(); told.textContent = got.blocked ? 'Mail Town may not look in your Downloads folder, so choose the file yourself.' : 'Nothing arrived, so the town stopped looking. Open Google’s page again, or choose the file yourself.'; $('by-hand').open = true; return; }
      }
      told.textContent = 'The key is here. Next is Google’s sign-in, with the same Gmail.'; document.title = '✓ Come back to Mail Town';
      if (document.hidden) await new Promise(r => { const back = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', back); r(); } }; document.addEventListener('visibilitychange', back); });
      document.title = title; await new Promise(r => setTimeout(r, 1200)); if (!over()) await go({});
    } catch (e) { if (!over()) { this.stopWaiting(); told.textContent = e.message; $('by-hand').open = true; } }
  }
  stopWaiting() {}
  /** Google's page did not switch on Gmail for this key. */
  askApi() {
    const { keys = [] } = this.status, project = keys.find(k => k.last)?.project;
    this.show('Switch on Gmail for your key', el('p', { textContent: 'Google made your key, but Gmail is not switched on for it yet. Press Enable on Google’s page, wait a minute, then sign in again.' }),
      el('div', { className: 'row' }, link('Open Google’s page', null, 'https://console.cloud.google.com/apis/library/gmail.googleapis.com' + (project ? '?project=' + encodeURIComponent(project) : ''), 'main'), el('button', { textContent: 'Sign in again', onclick: () => this.signIn({}).catch(e => toast(e.message, true)) }), el('button', { className: 'quiet', textContent: 'Not now', onclick: () => this.close() })));
  }
  async signIn(options) { await this.leave(); location.href = (await this.request('/api/accounts/add', options)).url; }

  /** Your Gmails: open, add, remove, and the locks. */
  async list(message) {
    const s = this.status = await this.request('/api/status'); if (s.gate !== 'open') return this.enter();
    const act = fn => async () => { try { await fn(); } catch (e) { toast(e.message, true); } };
    const lockAfter = el('select', { id: 'lock-after', onchange: act(async () => { await this.request('/api/vault/lock-after', { minutes: Number(lockAfter.value) }); }) }, ...LOCKS.map(([v, t]) => el('option', { value: v, textContent: t }))); lockAfter.value = s.lockAfter;
    if (!s.accounts.length) return this.askGoogle(message);
    this.show('Your Gmails', message && el('p', { textContent: message }),
      el('ul', { className: 'places' }, ...s.accounts.map(a => el('li', {}, el('div', {}, el('b', { textContent: a.email }), el('span', { textContent: a.signedOut ? 'Google ended this sign-in' : `${a.email === s.current ? 'Open now. ' : ''}${a.canArchive ? 'Can read and archive' : 'Can only read'}` })), el('div', { className: 'pair' }, a.signedOut && el('button', { className: 'main', textContent: 'Sign in again', onclick: act(() => this.signIn({ email: a.email, write: a.canArchive })) }), !a.signedOut && a.email !== s.current && el('button', { textContent: 'Open', onclick: act(() => this.change(a.email)) }), el('button', { className: 'quiet', textContent: 'Remove', onclick: () => this.askRemove(a.email) }))))),
      el('div', { className: 'row' }, el('button', { textContent: 'Add another Gmail', onclick: () => this.askGoogle() })),
      el('label', { className: 'job' }, el('b', { textContent: 'Lock by itself' }), lockAfter),
      el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Done', onclick: () => this.close() }), el('button', { textContent: 'Lock now', onclick: () => this.lock() }), !s.auto && el('button', { className: 'quiet', textContent: 'Change town key', onclick: () => this.askRekey() }), el('button', { className: 'quiet', textContent: s.auto ? 'Use my own town key' : 'Stop asking for my key', onclick: () => (s.auto ? this.askOwn() : this.askAuto()) })));
  }
  async change(email) { await this.leave(); this.status = await this.request('/api/accounts/open', { email }); await this.enter(); toast(`Now open: ${email}`); }
  askRemove(email) {
    this.show(`Remove ${email}?`, el('p', { textContent: 'Its sign-in, its town and its undo steps are erased from the vault, and Mail Town’s permission is taken back at Google. Nothing in that Gmail changes.' }),
      el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Remove this Gmail', onclick: async () => { try { await this.leave(); const r = await this.request('/api/accounts/remove', { email }); if (!r.revoked) toast('Removed here. Google could not be reached, so also remove Mail Town under “Third-party connections” in your Google account.', true); const s = await this.request('/api/status'); if (s.connected) await this.open(s); else this.shut(); await this.list(); } catch (e) { toast(e.message, true); } } }), el('button', { textContent: 'Keep it', onclick: () => this.list() })));
  }
  askOwn() {
    this.show('Use your own town key', el('p', { textContent: 'Now this computer remembers the key, so the town opens for whoever uses your computer account. With your own key it opens only for somebody who knows it.' }),
      this.form('Use this key', async f => { if (f.get('key') !== f.get('again')) throw new Error('The two keys are not the same.'); await this.request('/api/vault/key', { key: f.get('key') }); this.close(); toast('From now on, only your town key opens the town'); }, this.field('key', 'Town key, at least 10 characters', 'new-password'), this.field('again', 'The same key again', 'new-password')));
  }
  askAuto() {
    this.show('Let this computer remember the key', el('p', { textContent: 'The town makes a new key and keeps it in this computer’s password store. It then opens by itself for whoever uses your computer account.' }),
      this.form('Stop asking me', async f => { try { await this.request('/api/vault/key', { auto: true, old: f.get('old') }); } catch (e) { throw e.code === 'NO_KEYCHAIN' ? new Error('This computer’s password store did not answer, so your own key stays.') : e; } this.close(); toast('The town now opens by itself on this computer'); }, this.field('old', 'Your town key, one last time', 'current-password')));
  }
  askRekey() {
    this.show('Change your town key', this.form('Change it', async f => { if (f.get('key') !== f.get('again')) throw new Error('The two new keys are not the same.'); await this.request('/api/vault/key', { old: f.get('old'), key: f.get('key') }); this.close(); toast('Your town key is changed'); }, this.field('old', 'Town key now', 'current-password'), this.field('key', 'New town key', 'new-password'), this.field('again', 'The same new key again', 'new-password')));
  }
  async lock() { await this.leave().catch(() => {}); try { await this.request('/api/vault/lock', {}); } catch { /* locked already */ } this.locked(); }
  /** The town locked itself, or somebody pressed Lock: take all mail off the screen. */
  async locked() {
    pass.set(''); this.shut(); let s = {}; try { s = this.status = await this.request('/api/status'); } catch { /* asked for the key, then */ }
    if (!s.auto) return this.askKey();
    this.show('Your town is locked', el('p', { textContent: 'All mail is off the screen.' }), el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Open the town', onclick: () => this.enter().catch(e => toast(e.message, true)) }), el('button', { textContent: 'Not now', onclick: () => this.close() })));
  }
}
