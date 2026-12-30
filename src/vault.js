import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'node:crypto';
import { chmod, mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const problem = (message, code) => Object.assign(new Error(message), { code, known: true });
const COST = { N: 2 ** 17, r: 8, p: 1 };
const derive = (key, salt, { N, r, p }) => new Promise((ok, no) => scrypt(key.normalize('NFKC'), salt, 32, { N, r, p, maxmem: 256 * N * r }, (e, k) => (e ? no(e) : ok(k))));
export const MIN_KEY = 10;

/** One encrypted file. Nothing in it can be read or changed without the town key. */
export class Vault {
  constructor(file, { cost = COST, now = Date.now } = {}) { Object.assign(this, { file, cost, now, data: null, key: null, wrong: 0, waitUntil: 0, auto: null, saving: Promise.resolve() }); }
  get open() { return this.data !== null; }
  async read() { try { return JSON.parse(await readFile(this.file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw problem('The vault file is damaged. Restore data/vault.json from a backup, or move it away to start again.', 'VAULT_DAMAGED'); } }
  async exists() { return (await this.read()) !== null; }
  /** The name under which this computer's password store knows the key, if the town made its own. */
  async autoId() { const id = this.open ? this.auto : (await this.read())?.auto; return typeof id === 'string' ? id : null; }

  async create(townKey, { auto = null } = {}) {
    if (await this.exists()) throw problem('This town already has a key.', 'BAD_INPUT');
    this.check(townKey);
    this.salt = randomBytes(16); this.key = await derive(townKey, this.salt, this.cost); this.auto = auto;
    this.data = { accounts: {}, prefs: {}, undo: {}, clients: {}, client: null, files: null, lockAfter: auto ? 0 : 60 };
    await this.save();
  }
  check(k) { if (typeof k !== 'string' || [...k].length < MIN_KEY) throw problem(`Use at least ${MIN_KEY} characters. A few random words work well.`, 'BAD_INPUT'); if (k.length > 500) throw problem('That is too long.', 'BAD_INPUT'); }

  /** One try at a time, so a burst of guesses cannot slip under the limit. */
  unlock(townKey) { const run = (this.trying ?? Promise.resolve()).then(() => this.tryKey(townKey)); this.trying = run.catch(() => {}); return run; }
  async tryKey(townKey) {
    const left = this.waitUntil - this.now();
    if (left > 0) throw problem(`Too many wrong tries. Wait ${Math.ceil(left / 1000)} seconds.`, 'WAIT');
    const box = await this.read();
    if (!box) throw problem('This town has no key yet.', 'BAD_INPUT');
    const { v, N, r, p } = box, salt = Buffer.from(String(box.salt), 'base64');
    if (v !== 1 || !(N >= 2 && N <= 2 ** 20) || !(r <= 16) || !(p <= 4)) throw problem('This vault was made by another version.', 'VAULT_DAMAGED');
    this.wrong++; if (this.wrong >= 5) this.waitUntil = this.now() + Math.min(600, 15 * 2 ** (this.wrong - 5)) * 1000;
    const key = await derive(String(townKey ?? '').slice(0, 500), salt, { N, r, p });
    let data;
    try {
      const d = createDecipheriv('aes-256-gcm', key, Buffer.from(box.iv, 'base64'), { authTagLength: 16 });
      d.setAAD(Buffer.from(this.label(box))); d.setAuthTag(Buffer.from(box.tag, 'base64'));
      const text = Buffer.concat([d.update(Buffer.from(box.data, 'base64')), d.final()]);
      data = JSON.parse(text.toString('utf8')); text.fill(0);
    } catch { key.fill(0); throw problem('That is not the town key.', 'WRONG_KEY'); }
    Object.assign(this, { wrong: 0, waitUntil: 0 });
    if (this.open) return void key.fill(0); // a second tab: what is in memory is newer than the file
    Object.assign(this, { data, key, salt, cost: { N, r, p }, auto: typeof box.auto === 'string' ? box.auto : null });
  }
  label({ N, r, p, salt }) { return `mail-town v1 ${N} ${r} ${p} ${salt}`; }

  /** Saves run one after another, and are swapped in whole. */
  save() {
    const run = this.saving.then(async () => {
      if (!this.open) return;
      const head = { v: 1, ...this.cost, salt: this.salt.toString('base64'), ...(this.auto && { auto: this.auto }) }, iv = randomBytes(12), c = createCipheriv('aes-256-gcm', this.key, iv, { authTagLength: 16 });
      c.setAAD(Buffer.from(this.label(head)));
      const data = Buffer.concat([c.update(JSON.stringify(this.data), 'utf8'), c.final()]);
      await mkdir(dirname(this.file), { recursive: true, mode: 0o700 });
      await writeFile(this.file + '.new', JSON.stringify({ ...head, iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') }), { mode: 0o600 });
      await chmod(this.file + '.new', 0o600); await rename(this.file + '.new', this.file);
    });
    this.saving = run.catch(() => {});
    return run;
  }
  async rekey(old, fresh, { auto = null } = {}) {
    this.check(fresh); await this.unlock(old);
    await this.saving; this.key.fill(0); this.cost = { ...COST, ...(this.cost.N < COST.N ? this.cost : {}) };
    this.salt = randomBytes(16); this.key = await derive(fresh, this.salt, this.cost); this.auto = auto; await this.save();
  }
  async lock() { await this.saving; this.key?.fill(0); this.key = this.data = this.auto = null; }
  /** For a lost key: the old vault is moved aside, never erased, and the town can start again. */
  async setAside() {
    if (this.open) throw problem('This town is open, so nothing is lost.', 'BAD_INPUT');
    if (!await stat(this.file).catch(() => null)) return;
    await rename(this.file, join(dirname(this.file), `vault-old-${new Date(this.now()).toISOString().replace(/[:.]/g, '-')}.json`));
    Object.assign(this, { wrong: 0, waitUntil: 0 });
  }
}
