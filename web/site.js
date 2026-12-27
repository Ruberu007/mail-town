// Mail Town as a website: the page talks to Gmail itself, and nobody else is involved.
import { Backlog, backlogRoutes } from '../src/backlog.js';
import { sumReceipts } from '../shared/visitors.js';
import { answerHere } from './demo-letters.js';
import { CLIENT, Google } from './google.js';
import { Door } from './door.js';
import { $, el, link, toast } from './ui.js';

if (globalThis.top !== globalThis.self) { document.body.replaceChildren('Mail Town does not open inside another page.'); throw new Error('framed'); }

const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } } };
const LIST = 'mail-town:gmails', ID = 'mail-town:client', UNDO = 'mail-town:undo:';
const saved = () => { try { const l = JSON.parse(store.get(LIST)); return Array.isArray(l) ? l.filter(a => typeof a?.email === 'string') : []; } catch { return []; } };
const built = document.querySelector('meta[name=google-client-id]')?.content ?? '';
const clientId = () => [built, store.get(ID) ?? ''].find(c => CLIENT.test(c)) ?? '';
const address = new URL('signin.html', location.href.split(/[?#]/)[0]).href;

const towns = new Map(), google = new Google({ clientId: clientId(), redirect: address, fetch: answerHere(who => ({ ...common, ...towns.get(who) })) });
let current = null;
const status = () => ({ gate: current && google.left(current) ? 'open' : 'new', ready: Boolean(clientId()), accounts: saved().map(a => ({ email: a.email })), current, connected: Boolean(current && google.left(current)), canArchive: google.canArchive(current) });
const common = { 'GET /api/status': async () => status(), 'POST /api/awake': async () => ({ ok: true }) };
/** If the browser's shelf is full, the oldest undo steps go first. */
const undoStore = email => ({ load: async () => { try { const s = JSON.parse(store.get(UNDO + email)); return Array.isArray(s) ? s : []; } catch { return []; } }, save: async steps => { for (let s = steps; ; s = s.slice(1)) { if (!s.length) return void store.set(UNDO + email, null); if (store.set(UNDO + email, JSON.stringify(s))) return; } } });
const ids = b => { if (!Array.isArray(b?.ids) || !b.ids.length || !b.ids.every(i => /^\w+$/.test(i))) throw new Error('No letters were given.'); return b.ids; };
function town(email) {
  const g = google.client(email), move = act => async (_, b) => { await act(ids(b)); return { ok: true }; };
  return {
    ...backlogRoutes(new Backlog({ gmail: g, store: undoStore(email) })),
    'GET /api/mail': async q => ({ demo: false, ...await g.listDaily([1, 3, 7].includes(Number(q.get('days'))) ? Number(q.get('days')) : 1) }),
    'GET /api/spam': () => g.spam(), 'GET /api/receipts': async () => sumReceipts(await g.receiptsThisMonth()), 'GET /api/reveal': async q => ({ text: await g.reveal(ids({ ids: [q.get('id')] })[0]) }),
    'POST /api/archive': move(i => g.archive(i)), 'POST /api/restore': move(i => g.restore(i)), 'POST /api/rescue': move(i => g.rescue(i)), 'POST /api/unrescue': move(i => g.returnToSpam(i)),
    'GET /api/prefs': async () => ({ prefs: store.get('mail-town:' + email) }),
    'POST /api/prefs': async (_, b) => { store.set('mail-town:' + email, String(b.prefs)); return { ok: true }; },
  };
}

/** The town's front door on a website: Google's own sign-in window, and the list of your Gmails. */
class SiteDoor extends Door {
  constructor(hooks) {
    super(hooks); this.closeLabel = 'Close my mail'; this.status = status();
    this.channel = new BroadcastChannel('mail-town-signin');
    this.channel.onmessage = ({ data }) => { if (typeof data?.answer !== 'string' || !google.mine(data.answer)) return; this.channel.postMessage({ got: data.id }); this.arrive(data.answer); };
  }
  get pass() { return ''; }
  /** Windows may only open straight from a press, so nothing waits before signIn. */
  async enter({ ask = true } = {}) {
    if (status().connected) return this.show_(current);
    if (!ask) return;
    if (!clientId()) return this.setup();
    const l = saved(); return l.length > 1 ? this.list() : this.signIn({ email: l[0]?.email });
  }
  async signIn({ email = '', write = saved().find(a => a.email === email)?.write } = {}) {
    google.clientId = clientId();
    const w = open(google.begin({ email, write }), '_blank', `popup,width=520,height=720,left=${Math.max(0, (screen.width - 520) / 2)},top=60`);
    this.wanted = email;
    this.show('Sign in with Google', el('p', { textContent: w === null ? 'Your browser blocked Google’s window. Allow pop-ups for this site, then try again.' : 'Finish in Google’s window. Mail Town never sees your password.' }),
      el('div', { className: 'row' }, el('button', { className: w === null ? 'main' : '', textContent: 'Open Google’s window again', onclick: () => this.signIn({ email, write }) }), el('button', { className: 'quiet', textContent: 'Cancel', onclick: () => { google.pending.clear(); this.close(); } })));
  }
  async arrive(answer) {
    try {
      const email = await google.finish(answer), l = saved().filter(a => a.email !== email);
      store.set(LIST, JSON.stringify([...l, { email, write: google.canArchive(email) }].sort((a, b) => a.email.localeCompare(b.email))));
      if (!towns.has(email)) towns.set(email, town(email));
      await this.show_(email);
      if (this.wanted && this.wanted !== email) toast(`Google opened ${email} instead of ${this.wanted}`, true); else toast(`Now open: ${email}`);
    } catch (e) { if (clientId()) this.list(e.message, true); }
  }
  async show_(email) {
    current = email; $('install').hidden = true; if ($('dialog').open) this.close(); await this.open(this.status = status());
    clearTimeout(this.hour); this.hour = setTimeout(() => this.paused(), google.left(email) - 5_000);
  }
  /** Google gives a page access for an hour at a time. Say so quietly, without taking the letters away. */
  paused() { const b = $('install'), email = current; if (!email) return; b.textContent = 'Continue with Google'; b.hidden = false; b.onclick = () => this.signIn({ email }); toast('Google’s hour is over. Press “Continue with Google” to go on.'); }

  async list(message) {
    const l = saved();
    if (current && !google.left(current)) return this.show('Continue with Google', el('p', { textContent: message ?? 'Google lets a page read mail for about an hour at a time.' }), el('p', { textContent: `One press opens ${current} again.` }), el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Continue', onclick: () => this.signIn({ email: current }) }), l.length > 1 && el('button', { textContent: 'Use another Gmail', onclick: () => { current = null; this.shut(); this.list(); } }), el('button', { className: 'quiet', textContent: 'Not now', onclick: () => this.close() })));
    this.show('Your Gmails', message && el('p', { textContent: message }), !l.length && el('p', { textContent: 'You sign in on Google’s own page. Mail Town never sees your password.' }),
      el('ul', { className: 'places' }, ...l.map(a => el('li', {}, el('div', {}, el('b', { textContent: a.email }), el('span', { textContent: `${a.email === current ? 'Open now. ' : ''}${a.write ? 'Can read and archive' : 'Can only read'}` })), el('div', { className: 'pair' }, a.email !== current && el('button', { textContent: 'Open', onclick: () => (google.left(a.email) ? this.show_(a.email).then(() => toast(`Now open: ${a.email}`)) : this.signIn({ email: a.email })) }), el('button', { className: 'quiet', textContent: 'Remove', onclick: () => this.askRemove(a.email) }))))),
      el('div', { className: 'row' }, el('button', { className: l.length ? '' : 'main', textContent: l.length ? 'Add another Gmail' : 'Sign in with Google', onclick: () => this.signIn() })),
      el('p', { className: 'fine', textContent: 'This browser remembers your addresses and your town, never your access or your letters. Closing the tab signs Mail Town out.' }),
      el('div', { className: 'row' }, el('button', { textContent: 'Done', onclick: () => this.close() }), !built && el('button', { className: 'quiet', textContent: 'Google key', onclick: () => this.setup() })));
  }
  askRemove(email) {
    this.show(`Remove ${email}?`, el('p', { textContent: 'Its town, kept letters and undo steps are erased from this browser. Nothing in that Gmail changes.' }), !google.left(email) && el('p', {}, 'To also take back the permission at Google, ', link('open your Google connections', null, 'https://myaccount.google.com/connections')),
      el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Remove this Gmail', onclick: async () => {
        if (email === current) { await this.leave(); current = null; clearTimeout(this.hour); $('install').hidden = true; this.shut(); }
        towns.delete(email); await google.revoke(email); for (const k of ['mail-town:' + email, UNDO + email]) store.set(k, null);
        store.set(LIST, JSON.stringify(saved().filter(a => a.email !== email))); this.list();
      } }), el('button', { textContent: 'Keep it', onclick: () => this.list() })));
  }
  /** Closes everything: access is dropped at once. */
  async lock() { await this.leave().catch(() => {}); for (const { email } of saved()) google.forget(email); towns.clear(); current = null; clearTimeout(this.hour); $('install').hidden = true; this.shut(); toast('Your mail is closed'); }

  setup() {
    const step = (...k) => el('li', {}, ...k), at = p => 'https://console.cloud.google.com/' + p, box = el('input', { type: 'text', readOnly: true, value: address, onfocus: () => box.select() }); box.setAttribute('aria-label', 'Address for Google');
    this.show('Connect this site to Google, once', el('p', { textContent: 'Google wants to know which site may ask for mail. It is free, takes about ten minutes, and works for all your Gmails.' }),
      el('ol', { className: 'howto' }, step(link('New project', null, at('projectcreate')), ' Name it Mail Town.'), step(link('Gmail API', null, at('apis/library/gmail.googleapis.com')), ' Press Enable.'), step(link('App details', null, at('auth/overview')), ' Get started, and choose External.'), step(link('Test users', null, at('auth/audience')), ' Add every Gmail you want in the town.'),
        step(link('Client', null, at('auth/clients')), ' Create a client of type Web application. Under “Authorized redirect URIs”, add this address:', box), step('Copy the client ID that Google shows, and paste it here. You do not need the secret.')),
      this.form('Save', async f => { const id = f.get('id').trim(); if (!CLIENT.test(id)) throw new Error('That is not a client ID. It ends in .apps.googleusercontent.com'); if (!store.set(ID, id)) throw new Error('This browser does not let the site remember anything. Private windows can cause that.'); this.list('Saved. This site is connected.'); }, el('label', { className: 'job' }, el('b', { textContent: 'Client ID' }), el('input', { type: 'text', name: 'id', required: true, autocomplete: 'off', spellcheck: false, value: store.get(ID) ?? '' }))));
  }
}
globalThis.mailTownDoor = SiteDoor;
