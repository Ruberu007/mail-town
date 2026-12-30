import { spawn } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const SERVICE = 'Mail Town', ID = /^[0-9a-f]{32}$/, SECRET = /^[0-9a-f]{64}$/;
const problem = () => Object.assign(new Error('This computer’s password store did not answer.'), { code: 'NO_KEYCHAIN', known: true });

/** Runs one of the computer's own tools. Secrets go in through its input, never where other programs can list them. */
function runTool(cmd, args, input = '') {
  return new Promise((ok, no) => {
    const p = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }), late = setTimeout(() => p.kill(), 30_000); let out = '';
    p.stdout.on('data', d => { out += d; }); p.stdin.on('error', () => {}); p.on('error', e => { clearTimeout(late); no(e); });
    p.on('close', code => { clearTimeout(late); code === 0 ? ok(out.trim()) : no(new Error(`${cmd} ended with ${code}`)); });
    p.stdin.end(input);
  });
}
const shell = script => ['-NoProfile', '-NonInteractive', '-Command', "$ErrorActionPreference = 'Stop'; Add-Type -AssemblyName System.Security; $in = [Console]::In.ReadToEnd().Trim(); " + script];
const SEAL = shell("[Console]::Out.Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($in), $null, 'CurrentUser')))");
const UNSEAL = shell("[Console]::Out.Write([Text.Encoding]::UTF8.GetString([Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String($in), $null, 'CurrentUser')))");

/** The password store that comes with the computer: Keychain on a Mac, Data Protection on Windows, the keyring on Linux. */
export class Keychain {
  constructor({ dir, platform = process.platform, run = runTool }) {
    const sealed = id => join(dir, `key-${id}.txt`); // Windows only: useless on another computer or in another Windows account
    this.tool = {
      darwin: {
        put: (id, s) => run('/usr/bin/security', ['-i'], `add-generic-password -U -s "${SERVICE}" -a ${id} -w ${s}\n`),
        get: id => run('/usr/bin/security', ['find-generic-password', '-s', SERVICE, '-a', id, '-w']),
        drop: id => run('/usr/bin/security', ['delete-generic-password', '-s', SERVICE, '-a', id]),
      },
      win32: {
        put: async (id, s) => { const box = await run('powershell.exe', SEAL, s); await mkdir(dir, { recursive: true }); await writeFile(sealed(id), box, { mode: 0o600 }); },
        get: async id => run('powershell.exe', UNSEAL, await readFile(sealed(id), 'utf8')),
        drop: id => rm(sealed(id), { force: true }),
      },
      linux: {
        put: (id, s) => run('secret-tool', ['store', `--label=${SERVICE}`, 'app', 'mail-town', 'town', id], s),
        get: id => run('secret-tool', ['lookup', 'app', 'mail-town', 'town', id]),
        drop: id => run('secret-tool', ['clear', 'app', 'mail-town', 'town', id]),
      },
    }[platform];
  }
  async get(id) {
    if (!this.tool || !ID.test(id)) throw problem();
    let s; try { s = await this.tool.get(id); } catch { throw problem(); }
    if (!SECRET.test(s)) throw problem();
    return s;
  }
  /** Kept only if it can also be read back, so a vault is never locked with a key that got lost. */
  async put(id, secret) {
    if (!this.tool || !ID.test(id) || !SECRET.test(secret)) throw problem();
    try { await this.tool.put(id, secret); } catch { throw problem(); }
    if (await this.get(id) !== secret) throw problem();
  }
  async drop(id) { try { if (ID.test(id)) await this.tool?.drop(id); } catch { /* nothing there to forget */ } }
}
