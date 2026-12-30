import { lstat, readFile, readdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';

/** Where this computer's browsers save files, unless they were told otherwise. */
export async function downloadsFolder({ platform = process.platform, home = homedir() } = {}) {
  if (platform === 'linux') try {
    const line = (await readFile(join(home, '.config/user-dirs.dirs'), 'utf8')).match(/^XDG_DOWNLOAD_DIR="(.+)"$/m)?.[1].replace('$HOME', home);
    if (line && isAbsolute(line)) return line;
  } catch { /* the usual name, then */ }
  return join(home, 'Downloads');
}

/** The newest key file from Google that arrived after `since`. No other file is ever opened. */
export async function newKeyFile(folder, since) {
  const found = [];
  for (const name of await readdir(folder)) {
    if (!/^client_secret.*\.json$/i.test(name)) continue;
    const path = join(folder, name), s = await lstat(path).catch(() => null), at = s && Math.max(s.mtimeMs, s.ctimeMs);
    if (s?.isFile() && s.size < 20_000 && at >= since) found.push({ path, at });
  }
  found.sort((a, b) => b.at - a.at);
  for (const f of found) try { return JSON.parse(await readFile(f.path, 'utf8')); } catch { /* still being written, or not a key */ }
  return null;
}
