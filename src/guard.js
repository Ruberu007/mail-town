import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const digest = s => createHash('sha256').update(String(s)).digest();

/** One pass per browser tab. Only its fingerprint is kept here. */
export class Passes {
  constructor(most = 8) { this.all = []; this.most = most; }
  issue() { const pass = randomBytes(32).toString('base64url'); this.all.push(digest(pass)); this.all = this.all.slice(-this.most); return pass; }
  ok(pass) { const d = digest(pass ?? ''); let hit = false; for (const p of this.all) hit = timingSafeEqual(p, d) || hit; return hit; }
  clear() { this.all = []; }
}

const ALLOWED = new Set(['gmail.googleapis.com', 'oauth2.googleapis.com']);
/** The only way out of this program: two Google hosts, encrypted, no redirects. */
export function onlyGoogle(fetch = globalThis.fetch) {
  return async (url, options = {}) => { const u = new URL(url); if (u.protocol !== 'https:' || !ALLOWED.has(u.hostname) || u.port || u.username) throw new Error('Blocked: Mail Town only talks to Gmail.'); return fetch(u, { ...options, redirect: 'error' }); };
}

/** Fingerprints of every file this town is made of. */
export async function fingerprints(root, folders) {
  const out = {};
  const walk = async dir => { for (const e of await readdir(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) await walk(p); else out[relative(root, p).split(sep).join('/')] = createHash('sha256').update(await readFile(p)).digest('base64url'); } };
  for (const f of folders) await walk(join(root, f));
  return out;
}
export const changes = (before, now) => [...new Set([...Object.keys(before), ...Object.keys(now)])].filter(k => before[k] !== now[k]).sort();
