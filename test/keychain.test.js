import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Keychain } from '../src/keychain.js';

const ID = 'ab'.repeat(16), KEY = 'cd'.repeat(32), gone = e => e.code === 'NO_KEYCHAIN';
/** Pretends to be each computer's own tool. */
function tools() {
  const kept = new Map(), calls = [];
  const run = async (cmd, args, input = '') => {
    calls.push([cmd, ...args].join(' ')); const miss = () => { throw new Error('not found'); };
    if (cmd === '/usr/bin/security') {
      if (args[0] === '-i') { const m = input.match(/^add-generic-password -U -s "Mail Town" -a (\w+) -w (\w+)\n$/); kept.set(m[1], m[2]); return ''; }
      const id = args[args.indexOf('-a') + 1]; if (args[0] === 'delete-generic-password') { kept.delete(id); return ''; } return kept.get(id) ?? miss();
    }
    if (cmd === 'secret-tool') { const id = args.at(-1); if (args[0] === 'store') { kept.set(id, input); return ''; } if (args[0] === 'clear') { kept.delete(id); return ''; } return kept.get(id) ?? miss(); }
    if (cmd === 'powershell.exe') return /::Protect\(/.test(args.at(-1)) ? Buffer.from([...input].reverse().join('')).toString('base64') : [...Buffer.from(input, 'base64').toString()].reverse().join('');
    throw new Error(cmd);
  };
  return { kept, calls, run };
}
for (const platform of ['darwin', 'win32', 'linux']) test(`${platform}: keeps, gives back and forgets the key, and never shows it in a command`, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'kc-')), t = tools(), k = new Keychain({ dir, platform, run: t.run });
  await assert.rejects(k.get(ID), gone); await k.put(ID, KEY); assert.equal(await k.get(ID), KEY); assert.ok(t.calls.every(c => !c.includes(KEY)));
  for (const f of await readdir(dir)) assert.ok(!(await readFile(join(dir, f), 'utf8')).includes(KEY));
  await k.drop(ID); await k.drop(ID); await assert.rejects(k.get(ID), gone);
});
test('a store that forgets, fails or does not exist is found out before a vault depends on it', async () => {
  for (const run of [async () => '', async () => { throw new Error('no'); }, async () => 'ef'.repeat(32)]) await assert.rejects(new Keychain({ dir: '/nowhere', platform: 'darwin', run }).put(ID, KEY), gone);
  await assert.rejects(new Keychain({ dir: '.', platform: 'sunos' }).put(ID, KEY), gone); await assert.rejects(new Keychain({ dir: '.', platform: 'linux', run: async () => KEY }).get('x"; rm'), gone); await assert.rejects(new Keychain({ dir: '.', platform: 'linux' }).get(null), gone);
});
