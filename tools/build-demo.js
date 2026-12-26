// Builds dist-demo/: the town with invented letters only, as plain files that need no server.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
const out = 'dist-demo';
await rm(out, { recursive: true, force: true });
await mkdir(`${out}/vendor`, { recursive: true }); await mkdir(`${out}/fonts`); await mkdir(`${out}/src`);
await cp('public', out, { recursive: true }); await cp('shared', `${out}/shared`, { recursive: true });
for (const f of ['demo.js', 'gmail.js', 'backlog.js', 'demo-backlog.js']) await cp(`src/${f}`, `${out}/src/${f}`);
for (const f of ['three.module.js', 'three.core.js']) await cp(`node_modules/three/build/${f}`, `${out}/vendor/${f}`);
await cp('node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2', `${out}/fonts/bricolage-grotesque-latin-standard-normal.woff2`);
await cp('node_modules/@fontsource-variable/eb-garamond/files/eb-garamond-latin-wght-normal.woff2', `${out}/fonts/eb-garamond-latin-wght-normal.woff2`);
const edit = async (f, ...pairs) => { let s = await readFile(`${out}/${f}`, 'utf8'); for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(`${f}: ${a} not found`); s = s.replaceAll(a, b); } await writeFile(`${out}/${f}`, s); };
await edit('index.html', ['href="/', 'href="'], ['<title>Mail Town</title>', '<title>Mail Town</title>\n<meta name="claude:search" content="Mail Town demo: an email inbox shown as a small 3D post town. Each sender is a character who walks in with letters to keep, archive or undo. All letters are invented.">'], ['<script type="module" src="/js/main.js">', '<script type="module" src="js/demo-api.js"></script>\n<script type="module" src="js/main.js">']);
await edit('style.css', ['url(/fonts/', 'url(fonts/'], ['url(/fonts-title/', 'url(fonts/']);
await edit('js/kit.js', ["'/vendor/", "'../vendor/"]);
for (const f of ['state', 'backlog', 'settings']) await edit(`js/${f}.js`, ["'../../shared/", "'../shared/"]);
await writeFile(`${out}/js/demo-api.js`, `import { demoMails, demoSpam, demoReceipts, demoReveal } from '../src/demo.js';
import { sumReceipts } from '../shared/visitors.js';
import { Backlog, backlogRoutes, memoryStore } from '../src/backlog.js';
import { demoGmail } from '../src/demo-backlog.js';
const old = backlogRoutes(new Backlog({ gmail: demoGmail(), store: memoryStore() }));
const answers = {
  '/api/status': () => ({ configured: false, connected: false, canArchive: false }),
  '/api/mail': () => ({ demo: true, account: null, more: false, mails: demoMails() }),
  '/api/spam': () => demoSpam(),
  '/api/receipts': () => sumReceipts(demoReceipts()),
  '/api/reveal': q => ({ text: demoReveal(q.get('id')) }),
};
const real = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const u = new URL(url, 'http://demo'), route = old[(init?.method ?? 'GET') + ' ' + u.pathname];
  if (route) {
    try { return new Response(JSON.stringify(await route(u.searchParams, init?.body && JSON.parse(init.body)))); }
    catch (e) { return new Response(JSON.stringify({ error: e.message, code: e.code }), { status: 400 }); }
  }
  return answers[u.pathname] ? new Response(JSON.stringify(answers[u.pathname](u.searchParams))) : real(url, init);
};
`);
