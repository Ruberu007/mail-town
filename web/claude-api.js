import { demoMails, demoSpam, demoReceipts, demoReveal } from '../src/demo.js';
import { sumReceipts } from '../shared/visitors.js';
import { Backlog, backlogRoutes, memoryStore } from '../src/backlog.js';
import { demoGmail } from '../src/demo-backlog.js';
const old = backlogRoutes(new Backlog({ gmail: demoGmail(), store: memoryStore() }));
import { PagedBacklog } from '../src/backlog-paged.js';
import { ConnectorGmail } from '../src/connector.js';

// ---- your own Gmail, through your connection in Claude ----
const kept = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* not kept */ } } };
let gmail = null, live = {};
/** Undo steps belong to one account. */
const undoStore = account => { const key = `mail-town:undo:${account}`; return { load: async () => { try { const s = JSON.parse(kept.get(key)); return Array.isArray(s) ? s : []; } catch { return []; } }, save: async s => kept.set(key, s.length ? JSON.stringify(s) : null) }; };
const ids = b => (Array.isArray(b?.ids) ? b.ids : []);
globalThis.mailTownHost = {
  remembered: kept.get('mail-town:mine') === 'yes',
  async connect() {
    const mcp = await globalThis.claude?.use('mcp').catch(() => null);
    if (!mcp) throw new Error('This page can only reach Gmail while it is open in Claude and you are signed in. Open it from your Claude account and try again.');
    const g = new ConnectorGmail({ mcp });
    let first = await g.listDaily(1); // asks for permission, and is the first look at the mail
    const b = new PagedBacklog({ gmail: { page: t => g.page(t), archive: i => g.archive(i), restore: i => g.restore(i) }, store: undoStore(first.account) });
    live = {
      ...backlogRoutes(b),
      'GET /api/mail': async q => { const d = Number(q.get('days')) || 1, got = d === 1 && first ? first : await g.listDaily(d); first = null; return { demo: false, ...got }; },
      'POST /api/archive': async (_, x) => { await g.archive(ids(x)); return { ok: true }; },
      'POST /api/restore': async (_, x) => { await g.restore(ids(x)); return { ok: true }; },
      'GET /api/reveal': async q => ({ text: g.reveal(q.get('id')) }),
      'GET /api/receipts': async () => sumReceipts(await g.receiptsThisMonth()),
      'GET /api/spam': async () => ({ letters: [], unavailable: true }),
      'POST /api/disconnect': async () => { kept.set('mail-town:mine', null); live = {}; return { ok: true }; },
    };
    kept.set('mail-town:mine', 'yes');
  },
  /** System notices exist only in the installed desktop app. */
  async notices() {
    const d = await globalThis.claude?.use('desktop').catch(() => null);
    if (!d?.notification) return null;
    return {
      state: () => d.permissions.state('notifications'), ask: async () => (await d.permissions.request(['notifications'])).notifications,
      show: body => d.notification.show({ body: body.slice(0, 300) }), badge: n => d.app.dock.setBadge(n ? String(n) : ''),
    };
  },
  async offerInstall(button) {
    const desktop = await globalThis.claude?.use('desktop').catch(() => null);
    if (desktop?.app) return desktop.app.dock.setIcon(icon()).catch(() => {});
    if (await desktop?.install?.state().catch(() => null) !== 'available') return;
    button.hidden = false;
    button.onclick = () => desktop.install.request().then(r => { if (r === 'installed') button.hidden = true; }, () => {});
  },
};
function icon() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256;
  g.fillStyle = '#8fb5b2'; g.beginPath(); g.roundRect(0, 0, 256, 256, 56); g.fill();
  g.fillStyle = '#cf2f24'; g.beginPath(); g.arc(128, 100, 56, Math.PI, 0); g.lineTo(184, 216); g.lineTo(72, 216); g.fill();
  g.fillStyle = '#a8231a'; g.fillRect(60, 94, 136, 18); g.fillStyle = '#231a18'; g.fillRect(94, 134, 68, 14); g.fillStyle = '#fdf6e6'; g.fillRect(104, 164, 48, 32);
  return c.toDataURL('image/png');
}

// ---- invented letters ----
const answers = {
  '/api/status': () => ({ configured: false, connected: false, canArchive: false }),
  '/api/mail': () => ({ demo: true, account: null, more: false, mails: demoMails() }),
  '/api/spam': () => demoSpam(),
  '/api/receipts': () => sumReceipts(demoReceipts()),
  '/api/reveal': q => ({ text: demoReveal(q.get('id')) }),
};
const real = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const u = new URL(url, 'http://demo'), name = (init?.method ?? 'GET') + ' ' + u.pathname, route = (u.searchParams.get('demo') ? old : live)[name];
  if (route) {
    try { return new Response(JSON.stringify(await route(u.searchParams, init?.body && JSON.parse(init.body)))); }
    catch (e) { return new Response(JSON.stringify({ error: e.message, code: e.code }), { status: 400 }); }
  }
  return answers[u.pathname] ? new Response(JSON.stringify(answers[u.pathname](u.searchParams))) : real(url, init);
};
