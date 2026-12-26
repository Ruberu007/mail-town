import http from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { sumReceipts } from '../shared/visitors.js';
import { GmailClient, GmailError } from './gmail.js';
import { GoogleAuth } from './oauth.js';
import { Vault } from './vault.js';
import { Passes, changes, fingerprints, onlyGoogle } from './guard.js';
import { Backlog, backlogRoutes, memoryStore } from './backlog.js';
import { demoGmail } from './demo-backlog.js';
import { demoSpam, demoMails, demoReceipts, demoReveal } from './demo.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const VENDOR = 'node_modules/three/build', FONTS = 'node_modules/@fontsource-variable/bricolage-grotesque/files', TITLES = 'node_modules/@fontsource-variable/eb-garamond/files';
const FOLDERS = { '/shared/': join(ROOT, 'shared'), '/vendor/': join(ROOT, VENDOR), '/fonts-title/': join(ROOT, TITLES), '/fonts/': join(ROOT, FONTS), '/': join(ROOT, 'public') };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const STATUS = { SIGNED_OUT: 401, LOCKED: 401, WRONG_KEY: 403, WAIT: 429, READ_ONLY: 403, NOT_FOUND: 404, BAD_INPUT: 400, BAD_STATE: 400, CHANGED: 409 };
const HEADERS = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; require-trusted-types-for 'script'; trusted-types 'none'",
  'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store',
  'cross-origin-opener-policy': 'same-origin', 'cross-origin-resource-policy': 'same-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=(), usb=(), clipboard-read=()',
};
const bad = message => new GmailError(message, 'BAD_INPUT');
const LOCKS = [15, 60, 240, 0]; // minutes; 0 = when the program stops

export async function createApp({ dir = join(ROOT, 'data'), port = 4310, fetch, vault = new Vault(join(dir, 'vault.json')), files = () => fingerprints(ROOT, ['public', 'shared', 'src', VENDOR]), now = Date.now } = {}) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  let config = {};
  try { config = JSON.parse(await readFile(join(dir, 'config.json'), 'utf8')); }
  catch (e) { if (e.code !== 'ENOENT') console.warn('data/config.json is not valid JSON, so it was ignored.'); }

  const out = onlyGoogle(fetch), passes = new Passes(), auth = new GoogleAuth({ vault, redirectUri: `http://127.0.0.1:${port}/auth/callback`, fetch: out });
  let used = now(), changed = [], towns = new Map();
  const lock = async () => { passes.clear(); auth.pending.clear(); towns = new Map(); changed = []; await vault.lock(); };
  const idle = setInterval(() => { const m = vault.data?.lockAfter; if (vault.open && m && now() - used > m * 60_000) lock().catch(console.error); }, 15_000); idle.unref();

  /** Each Gmail has its own client, backlog and undo steps. */
  const town = email => {
    if (!vault.data.accounts[email]) throw new GmailError('That Gmail is not saved here.', 'SIGNED_OUT');
    if (!towns.has(email)) {
      const gmail = new GmailClient({ getToken: () => auth.getToken(email), config, fetch: out });
      const store = { load: async () => structuredClone(vault.data?.undo[email] ?? []), save: async s => { if (vault.open) { vault.data.undo[email] = structuredClone(s); await vault.save(); } } };
      towns.set(email, { gmail, backlog: backlogRoutes(new Backlog({ gmail, store })) });
    }
    return towns.get(email);
  };
  const enter = async () => {
    used = now(); const seen = await files();
    if (!vault.data.files) { vault.data.files = seen; await vault.save(); changed = []; } else changed = changes(vault.data.files, seen);
    return { pass: passes.issue(), changed: changed.length };
  };
  const about = () => ({ ready: Boolean(vault.data.client), accounts: auth.accounts(), current: vault.data.current ?? null, lockAfter: vault.data.lockAfter, changed: changed.slice(0, 40) });

  // Before the town is open, only these answer.
  const gate = {
    'POST /api/vault/create': async (_, b) => { await vault.create(b?.key); return enter(); },
    'POST /api/vault/unlock': async (_, b) => { await vault.unlock(b?.key); return enter(); },
  };
  // With a pass, but still before any mail.
  const desk = {
    'POST /api/vault/lock': async () => { await lock(); return { ok: true }; },
    'POST /api/vault/trust': async () => { vault.data.files = await files(); changed = []; await vault.save(); return about(); },
  };
  const house = {
    'POST /api/vault/key': async (_, b) => { await vault.rekey(b?.old, b?.key); return { ok: true }; },
    'POST /api/vault/lock-after': async (_, b) => { if (!LOCKS.includes(b?.minutes)) throw bad('Choose one of the times.'); vault.data.lockAfter = b.minutes; await vault.save(); return about(); },
    'POST /api/google-key': async (_, b) => { await auth.setClient(b); return about(); },
    'POST /api/accounts/add': async (_, b) => ({ url: auth.start({ write: b?.write === true, email: typeof b?.email === 'string' && vault.data.accounts[b.email] ? b.email : '' }) }),
    'POST /api/accounts/open': async (_, b) => { town(b?.email); vault.data.current = b.email; await vault.save(); return about(); },
    'POST /api/accounts/remove': async (_, b) => { const r = await auth.remove(String(b?.email)); towns.delete(b.email); return { ...r, ...about() }; },
    'POST /api/awake': async () => ({ ok: true }),
  };
  const mail = {
    'GET /api/mail': async (q, _, t) => { const d = Number(q.get('days')); return { demo: false, ...await t.gmail.listDaily([1, 3, 7].includes(d) ? d : 1) }; },
    'GET /api/spam': (q, _, t) => t.gmail.spam(),
    'GET /api/receipts': async (q, _, t) => sumReceipts(await t.gmail.receiptsThisMonth()),
    'GET /api/reveal': async (q, _, t) => { const id = q.get('id') ?? ''; if (!/^\w+$/.test(id)) throw bad('Unknown letter.'); return { text: await t.gmail.reveal(id) }; },
    'POST /api/archive': async (_, b, t) => { await t.gmail.archive(idsIn(b)); return { ok: true }; },
    'POST /api/restore': async (_, b, t) => { await t.gmail.restore(idsIn(b)); return { ok: true }; },
    'POST /api/rescue': async (_, b, t) => { await t.gmail.rescue(idsIn(b)); return { ok: true }; },
    'POST /api/unrescue': async (_, b, t) => { await t.gmail.returnToSpam(idsIn(b)); return { ok: true }; },
    'GET /api/prefs': async (q, _, t, email) => ({ prefs: vault.data.prefs[email] ?? null }),
    'POST /api/prefs': async (_, b, t, email) => { if (typeof b?.prefs !== 'string' || b.prefs.length > 400_000) throw bad('Too much to keep.'); vault.data.prefs[email] = b.prefs; await vault.save(); return { ok: true }; },
  };
  const demo = {
    'GET /api/mail': async () => ({ demo: true, account: null, more: false, mails: demoMails() }), 'GET /api/spam': async () => demoSpam(), 'GET /api/receipts': async () => sumReceipts(demoReceipts()),
    'GET /api/reveal': async q => { const text = demoReveal(q.get('id')); if (!text) throw new GmailError('That letter is no longer here.', 'NOT_FOUND'); return { text }; },
    ...backlogRoutes(new Backlog({ gmail: demoGmail(), store: memoryStore() })),
  };

  const json = (res, status, body) => { res.writeHead(status, { ...HEADERS, 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  const go = (res, to) => { res.writeHead(302, { ...HEADERS, location: to }); res.end(); };

  const server = http.createServer(async (req, res) => {
    let path = '';
    try {
      const here = server.address().port, hosts = [`127.0.0.1:${here}`, `localhost:${here}`];
      if (!hosts.includes(req.headers.host)) return json(res, 403, { error: 'Open Mail Town at http://127.0.0.1:' + here });
      const site = req.headers['sec-fetch-site'], url = new URL(req.url, 'http://local'); path = url.pathname;
      if (path.startsWith('/api/')) {
        // Requests from any other page, even one on this computer, stop here.
        if ((req.headers.origin && !hosts.some(h => req.headers.origin === 'http://' + h)) || (site && site !== 'same-origin') || (req.method === 'POST' && !/^application\/json\b/.test(req.headers['content-type'] ?? ''))) return json(res, 403, { error: 'Blocked a request from another page.' });
        const name = `${req.method} ${path}`, q = url.searchParams, body = req.method === 'POST' ? await readBody(req) : null;
        if (q.get('demo')) return demo[name] ? json(res, 200, await demo[name](q, body)) : json(res, 404, { error: 'Not found' });
        const inside = vault.open && passes.ok(req.headers['x-town-pass']);
        if (name === 'GET /api/status') {
          const state = !await vault.exists() ? 'new' : !inside ? 'locked' : changed.length ? 'changed' : 'open', a = state === 'open' || state === 'changed' ? about() : null, now_ = a?.accounts.find(x => x.email === a.current);
          return json(res, 200, { gate: state, ...a, connected: state === 'open' && Boolean(now_), canArchive: Boolean(now_?.canArchive) });
        }
        if (gate[name]) return json(res, 200, await gate[name](q, body));
        if (!inside) throw new GmailError('The town is locked.', 'LOCKED');
        if (req.headers['x-town-quiet'] !== '1') used = now();
        if (desk[name]) return json(res, 200, await desk[name](q, body));
        if (changed.length) throw new GmailError('The town’s files have changed. Look at that first.', 'CHANGED');
        if (house[name]) return json(res, 200, await house[name](q, body));
        const email = String(req.headers['x-town-account'] ?? '').toLowerCase(), t = town(email), route = mail[name] ?? t.backlog[name];
        return route ? json(res, 200, await route(q, body, t, email)) : json(res, 404, { error: 'Not found' });
      }
      if (req.method !== 'GET') return json(res, 404, { error: 'Not found' });
      if (path === '/auth/callback') { // proven by its one-time state, which only an open town can hand out
        if (url.searchParams.get('error')) return go(res, '/?signin=cancelled');
        await auth.finish(url.searchParams.get('code') ?? '', url.searchParams.get('state') ?? '');
        return go(res, '/?signin=done');
      }
      return await serveFile(res, path);
    } catch (e) {
      const known = e instanceof GmailError || e.known;
      if (!known) console.error('Mail Town error:', e?.message);
      if (path.startsWith('/auth/')) return go(res, '/?signin=' + encodeURIComponent(known ? e.code : 'failed'));
      json(res, known ? STATUS[e.code] ?? 502 : 500, { error: known ? e.message : 'Something broke in Mail Town. The window it runs in has details.', code: e.code });
    }
  });
  server.requestTimeout = 60_000; server.headersTimeout = 15_000; server.on('close', () => { clearInterval(idle); lock().catch(() => {}); });

  async function serveFile(res, pathname) {
    let path;
    try { path = decodeURIComponent(pathname); } catch { return json(res, 400, { error: 'Bad address' }); }
    const prefix = Object.keys(FOLDERS).find(p => path.startsWith(p));
    const file = normalize(join(FOLDERS[prefix], path === '/' ? 'index.html' : path.slice(prefix.length)));
    if (path.includes('\0') || !file.startsWith(FOLDERS[prefix] + sep) || !TYPES[extname(file)]) return json(res, 404, { error: 'Not found' });
    let data; try { data = await readFile(file); } catch { return json(res, 404, { error: 'Not found' }); }
    res.writeHead(200, { ...HEADERS, 'content-type': TYPES[extname(file)] }); res.end(data);
  }

  await new Promise((ok, no) => { server.once('error', no); server.listen(port, '127.0.0.1', ok); });
  return server;
}

async function readBody(req) {
  const parts = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > 500_000) throw bad('Too much at once.'); parts.push(chunk); }
  if (!size) return {};
  try { return JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { throw bad('Could not read that request.'); }
}
function idsIn(body) {
  const ids = body?.ids;
  if (!Array.isArray(ids) || !ids.length || ids.length > 1000 || !ids.every(i => typeof i === 'string' && /^\w+$/.test(i))) throw bad('No letters were given.');
  return ids;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 4310, at = `http://127.0.0.1:${port}`;
  const show = () => { if (!process.argv.includes('--open')) return; const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', at]] : process.platform === 'darwin' ? ['open', [at]] : ['xdg-open', [at]]; spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); };
  try { await createApp({ port }); console.log(`Mail Town is open at ${at}\nKeep this window open while you play. Close it to stop the town.`); show(); }
  catch (e) {
    if (e.code === 'EADDRINUSE') { console.error(`Something already uses ${at}. If it is Mail Town, just open that address. Otherwise close it first, so nothing can pretend to be your town.`); process.exit(1); }
    console.error(e.message); process.exit(1);
  }
}
