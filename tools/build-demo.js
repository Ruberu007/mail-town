// Builds dist-demo/: the town as plain files that need no server. It opens on invented letters, and
// inside Claude it can use the reader's own Gmail connection (web/claude-api.js).
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
const out = 'dist-demo';
await rm(out, { recursive: true, force: true });
await mkdir(`${out}/vendor`, { recursive: true }); await mkdir(`${out}/fonts`); await mkdir(`${out}/src`);
await cp('public', out, { recursive: true }); await cp('shared', `${out}/shared`, { recursive: true });
for (const f of ['demo.js', 'gmail.js', 'backlog.js', 'demo-backlog.js', 'backlog-paged.js', 'connector.js']) await cp(`src/${f}`, `${out}/src/${f}`);
for (const f of ['three.module.js', 'three.core.js']) await cp(`node_modules/three/build/${f}`, `${out}/vendor/${f}`);
await cp('node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2', `${out}/fonts/bricolage-grotesque-latin-standard-normal.woff2`);
await cp('node_modules/@fontsource-variable/eb-garamond/files/eb-garamond-latin-wght-normal.woff2', `${out}/fonts/eb-garamond-latin-wght-normal.woff2`);
const edit = async (f, ...pairs) => { let s = await readFile(`${out}/${f}`, 'utf8'); for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(`${f}: ${a} not found`); s = s.replaceAll(a, b); } await writeFile(`${out}/${f}`, s); };
await edit('index.html', ['href="/', 'href="'], [', viewport-fit=cover', ''], ['<title>Mail Town</title>', '<title>Mail Town</title>\n<meta name="claude:search" content="Mail Town: an email inbox shown as a small 3D Renaissance town. Each sender is a character waiting outside the right building with letters to keep, archive or undo. It opens on invented demo letters, and can show your own Gmail through your Gmail connection in Claude. Also an inbox cleaner and email game.">'], ['<script type="module" src="/js/main.js">', '<script type="application/json" id="claude-artifacts-manifest">{"permissions": ["notifications"]}</script>\n<script type="module" src="js/claude-api.js"></script>\n<script type="module" src="js/main.js">']);
await edit('style.css', ['url(/fonts/', 'url(fonts/'], ['url(/fonts-title/', 'url(fonts/']);
await edit('js/kit.js', ["'/vendor/", "'../vendor/"]);
for (const f of ['state', 'backlog', 'settings']) await edit(`js/${f}.js`, ["'../../shared/", "'../shared/"]);
await cp('web/claude-api.js', `${out}/js/claude-api.js`);
