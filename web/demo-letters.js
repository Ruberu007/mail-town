import { demoMails, demoSpam, demoReceipts, demoReveal } from '../src/demo.js';
import { sumReceipts } from '../shared/visitors.js';
import { Backlog, backlogRoutes, memoryStore } from '../src/backlog.js';
import { demoGmail } from '../src/demo-backlog.js';

const demo = {
  ...backlogRoutes(new Backlog({ gmail: demoGmail(), store: memoryStore() })),
  'GET /api/mail': async () => ({ demo: true, account: null, more: false, mails: demoMails() }),
  'GET /api/spam': async () => demoSpam(),
  'GET /api/receipts': async () => sumReceipts(demoReceipts()),
  'GET /api/reveal': async q => ({ text: demoReveal(q.get('id')) }),
};
/** Answers the town's own requests inside the page. routes(account) gives those for real mail. */
export function answerHere(routes) {
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const u = new URL(url, 'http://town'); if (!u.pathname.startsWith('/api/')) return real(url, init);
    const route = (u.searchParams.get('demo') ? demo : routes(init?.headers?.['x-town-account']))[`${init?.method ?? 'GET'} ${u.pathname}`];
    if (!route) return new Response(JSON.stringify({ error: 'This Gmail is not open.', code: 'SIGNED_OUT' }), { status: 401 });
    try { return new Response(JSON.stringify(await route(u.searchParams, init?.body && JSON.parse(init.body)))); }
    catch (e) { return new Response(JSON.stringify({ error: e.message, code: e.code }), { status: 400 }); }
  };
  return real;
}
