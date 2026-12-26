// Downloads the town's three parts (3D engine and two fonts) when they are missing or out of date.
// npm checks each one against the fingerprint in package-lock.json, and no install scripts may run.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), stamp = join(root, 'node_modules', '.mail-town');
const lock = readFileSync(join(root, 'package-lock.json'), 'utf8'), want = createHash('sha256').update(lock).digest('hex');
const parts = Object.keys(JSON.parse(lock).packages).filter(Boolean);
const ready = () => existsSync(stamp) && readFileSync(stamp, 'utf8') === want && parts.every(p => existsSync(join(root, p, 'package.json')));
if (!ready()) {
  console.log('Getting the parts the town is built from...');
  try { execSync('npm ci --omit=dev --ignore-scripts --no-audit --no-fund --no-update-notifier --loglevel=error', { cwd: root, stdio: 'inherit' }); writeFileSync(stamp, want); }
  catch { console.error('\nThe parts could not be downloaded. Check your internet connection, then open Mail Town again.'); process.exit(1); }
}
