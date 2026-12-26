import http from 'node:http';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { sumReceipts } from '../shared/visitors.js';
import { GmailClient, GmailError } from './gmail.js';
import { GoogleAuth } from './oauth.js';
import { Backlog, backlogRoutes, memoryStore } from './backlog.js';
import { demoGmail } from './demo-backlog.js';
import { demoSpam, demoMails, demoReceipts, demoReveal } from './demo.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FOLDERS = {
  '/shared/': join(ROOT, 'shared'),
  '/vendor/': join(ROOT, 'node_modules/three/build'),
  '/fonts-title/': join(ROOT, 'node_modules/@fontsource-variable/eb-garamond/files'),
  '/fonts/': join(ROOT, 'node_modules/@fontsource-variable/bricolage-grotesque/files'),
  '/': join(ROOT, 'public'),
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const STATUS = { SIGNED_OUT: 401, READ_ONLY: 403, NOT_FOUND: 404, BAD_INPUT: 400, BAD_STATE: 400 };
const HEADERS = {
  'content-security-policy': "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store',
};
const bad = message => new GmailError(message, 'BAD_INPUT');

export async function createApp({ dir = join(ROOT, 'data'), port = 4310, fetch } = {}) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  let config = {};
  try { config = JSON.parse(await readFile(join(dir, 'config.json'), 'utf8')); }
  catch (e) { if (e.code !== 'ENOENT') console.warn('data/config.json is not valid JSON, so it was ignored.'); }

  const auth = new GoogleAuth({ dir, redirectUri: `http://127.0.0.1:${port}/auth/callback`, fetch });
  const gmail = new GmailClient({ getToken: () => auth.getToken(), config, fetch });

  const backlog = new Backlog({ gmail, store: fileStore(join(dir, 'backlog-undo.json')) });
  const real = backlogRoutes(backlog);
  const demo = backlogRoutes(new Backlog({ gmail: demoGmail(), store: memoryStore() }));

  const json = (res, status, body) => { res.writeHead(status, { ...HEADERS, 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  const go = (res, to) => { res.writeHead(302, { ...HEADERS, location: to }); res.end(); };

  const routes = {
    'GET /api/status': async () => auth.status(),
    'GET /api/mail': async q => {
      if (q.get('demo')) return { demo: true, account: null, more: false, mails: demoMails() };
      const days = [1, 3, 7].includes(Number(q.get('days'))) ? Number(q.get('days')) : 1;
      return { demo: false, ...await gmail.listDaily(days) };
    },
    'GET /api/spam': async q => (q.get('demo') ? demoSpam() : gmail.spam()),
    'POST /api/rescue': async (_, body) => { await gmail.rescue(idsIn(body)); return { ok: true }; },
    'POST /api/unrescue': async (_, body) => { await gmail.returnToSpam(idsIn(body)); return { ok: true }; },
    'GET /api/receipts': async q => sumReceipts(q.get('demo') ? demoReceipts() : await gmail.receiptsThisMonth()),
    'GET /api/reveal': async q => {
      const id = q.get('id') ?? '';
      if (!/^\w+$/.test(id)) throw bad('Unknown letter.');
      const text = q.get('demo') ? demoReveal(id) : await gmail.reveal(id);
      if (!text) throw new GmailError('That letter is no longer here.', 'NOT_FOUND');
      return { text };
    },
    'POST /api/archive': async (_, body) => { await gmail.archive(idsIn(body)); return { ok: true }; },
    'POST /api/restore': async (_, body) => { await gmail.restore(idsIn(body)); return { ok: true }; },
    'POST /api/disconnect': async () => { await auth.disconnect(); await backlog.forget(); return { ok: true }; },
  };

  const server = http.createServer(async (req, res) => {
    try {
      // Other websites must not be able to reach your mail through this local server.
      const here = server.address().port;
      const hosts = [`127.0.0.1:${here}`, `localhost:${here}`];
      if (!hosts.includes(req.headers.host)) return json(res, 403, { error: 'Open Mail Town at http://127.0.0.1:' + here });
      if (req.method === 'POST' && (req.headers['x-mail-town'] !== '1' || (req.headers.origin && !hosts.some(h => req.headers.origin === 'http://' + h))))
        return json(res, 403, { error: 'Blocked a request from another site.' });

      const url = new URL(req.url, 'http://local');
      if (url.pathname === '/auth/start') return go(res, await auth.start(url.searchParams.get('write') === '1'));
      if (url.pathname === '/auth/callback') {
        if (url.searchParams.get('error')) return go(res, '/?signin=cancelled');
        await auth.finish(url.searchParams.get('code') ?? '', url.searchParams.get('state') ?? '');
        return go(res, '/?signin=done');
      }
      const name = `${req.method} ${url.pathname}`, route = routes[name] ?? (url.searchParams.get('demo') ? demo : real)[name];
      if (route) return json(res, 200, await route(url.searchParams, req.method === 'POST' ? await readBody(req) : null));
      if (req.method !== 'GET' || url.pathname.startsWith('/api/')) return json(res, 404, { error: 'Not found' });
      return await serveFile(res, url.pathname);
    } catch (e) {
      const known = e instanceof GmailError || e.known;
      if (!known) console.error(e);
      if (req.url.startsWith('/auth/')) return go(res, '/?signin=' + encodeURIComponent(known ? e.code : 'failed'));
      json(res, known ? STATUS[e.code] ?? 502 : 500, { error: known ? e.message : 'Something broke in Mail Town. The terminal has details.', code: e.code });
    }
  });

  async function serveFile(res, pathname) {
    let path;
    try { path = decodeURIComponent(pathname); } catch { return json(res, 400, { error: 'Bad address' }); }
    const prefix = Object.keys(FOLDERS).find(p => path.startsWith(p));
    const file = normalize(join(FOLDERS[prefix], path === '/' ? 'index.html' : path.slice(prefix.length)));
    if (path.includes('\0') || !file.startsWith(FOLDERS[prefix] + sep) || !TYPES[extname(file)]) return json(res, 404, { error: 'Not found' });
    try {
      const data = await readFile(file);
      res.writeHead(200, { ...HEADERS, 'content-type': TYPES[extname(file)] });
      res.end(data);
    } catch { json(res, 404, { error: 'Not found' }); }
  }

  await new Promise((ok, no) => { server.once('error', no); server.listen(port, '127.0.0.1', ok); });
  return server;
}

const fileStore = file => ({
  async load() { try { const s = JSON.parse(await readFile(file, 'utf8')); return Array.isArray(s) ? s : []; } catch { return []; } },
  // Written beside, then swapped in, so a crash cannot leave half a file.
  async save(steps) { await writeFile(file + '.new', JSON.stringify(steps), { mode: 0o600 }); await rename(file + '.new', file); },
});

async function readBody(req) {
  let text = '';
  for await (const chunk of req) { text += chunk; if (text.length > 100_000) throw bad('Too much at once.'); }
  if (!text) return {};
  try { return JSON.parse(text); } catch { throw bad('Could not read that request.'); }
}
function idsIn(body) {
  const ids = body?.ids;
  if (!Array.isArray(ids) || !ids.length || ids.length > 1000 || !ids.every(i => typeof i === 'string' && /^\w+$/.test(i))) throw bad('No letters were given.');
  return ids;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 4310;
  try { await createApp({ port }); console.log(`Mail Town is open at http://127.0.0.1:${port}`); }
  catch (e) {
    console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Is Mail Town already open? Or try: PORT=4311 npm start` : e);
    process.exit(1);
  }
}
