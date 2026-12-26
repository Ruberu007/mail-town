import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const file = n => readFile(new URL('../' + n, import.meta.url), 'utf8');
test('one pinned Node.js, with a fingerprint for every kind of computer', async () => {
  const lines = (await file('tools/node.txt')).split('\n').filter(l => l && !l.startsWith('#'));
  for (const l of lines) assert.match(l, /^[0-9a-f]{64}  node-v\d+\.\d+\.\d+-[\w-]+\.(zip|tar\.gz)$/);
  assert.deepEqual(lines.map(l => l.match(/\d+-([a-z]+-\w+)\./)[1]).sort(), ['darwin-arm64', 'darwin-x64', 'linux-arm64', 'linux-x64', 'win-arm64', 'win-x64']);
  assert.equal(new Set(lines.map(l => l.match(/v[\d.]+\d/)[0])).size, 1);
});
test('every package comes from npm with a fingerprint', async () => { for (const [k, p] of Object.entries(JSON.parse(await file('package-lock.json')).packages)) if (k) { assert.match(p.resolved, /^https:\/\/registry\.npmjs\.org\//); assert.match(p.integrity, /^sha512-/); } });
test('the Windows launcher keeps Windows line endings', async () => { const s = await file('Mail Town (Windows).cmd'); assert.equal(s.split('\n').length, s.split('\r\n').length); });
