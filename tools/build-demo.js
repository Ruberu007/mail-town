// Builds the town as plain files that need no server. It opens on invented letters.
// dist-demo/ is the page inside Claude, with the reader's Gmail connection there (web/claude-api.js).
// dist-site/ is a website of its own, with Google sign-in in the browser (web/site.js).
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
const site = process.argv[2] === 'site', out = site ? 'dist-site' : 'dist-demo';
await rm(out, { recursive: true, force: true });
await mkdir(`${out}/vendor`, { recursive: true }); await mkdir(`${out}/fonts`); await mkdir(`${out}/src`);
await cp('public', out, { recursive: true }); await cp('shared', `${out}/shared`, { recursive: true });
for (const f of ['demo.js', 'gmail.js', 'backlog.js', 'demo-backlog.js', 'backlog-paged.js', 'connector.js']) await cp(`src/${f}`, `${out}/src/${f}`);
for (const f of ['three.module.js', 'three.core.js']) await cp(`node_modules/three/build/${f}`, `${out}/vendor/${f}`);
await cp('node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2', `${out}/fonts/bricolage-grotesque-latin-standard-normal.woff2`);
await cp('node_modules/@fontsource-variable/eb-garamond/files/eb-garamond-latin-wght-normal.woff2', `${out}/fonts/eb-garamond-latin-wght-normal.woff2`);
const edit = async (f, ...pairs) => { let s = await readFile(`${out}/${f}`, 'utf8'); for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(`${f}: ${a} not found`); s = s.replaceAll(a, b); } await writeFile(`${out}/${f}`, s); };
await edit('index.html', ['href="/', 'href="'], [', viewport-fit=cover', ''], ...(site ? [] : [['<title>Mail Town</title>', '<title>Mail Town</title>\n<meta name="claude:search" content="Mail Town: an email inbox shown as a small 3D Renaissance town. Each sender is a character waiting outside the right building with letters to keep, archive or undo. It opens on invented demo letters, and can show your own Gmail through your Gmail connection in Claude. Also an inbox cleaner and email game.">']]), ['<script type="module" src="/js/main.js">', site ? `<script type="module" src="js/site.js"></script>\n<script type="module" src="js/main.js">` : '<script type="application/json" id="claude-artifacts-manifest">{"permissions": ["notifications"]}</script>\n<script type="module" src="js/claude-api.js"></script>\n<script type="module" src="js/main.js">']);
await edit('style.css', ['url(/fonts/', 'url(fonts/'], ['url(/fonts-title/', 'url(fonts/']);
await edit('js/kit.js', ["'/vendor/", "'../vendor/"]);
for (const f of ['state', 'backlog', 'settings']) await edit(`js/${f}.js`, ["'../../shared/", "'../shared/"]);
await cp('web/demo-letters.js', `${out}/js/demo-letters.js`);
if (!site) await cp('web/claude-api.js', `${out}/js/claude-api.js`);
else {
  for (const f of ['site.js', 'google.js', 'signin.js']) await cp(`web/${f}`, `${out}/js/${f}`);
  await cp('web/signin.html', `${out}/signin.html`);
  const { googleClientId: id = '' } = JSON.parse(await readFile('site.config.json', 'utf8'));
  if (id && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(id)) throw new Error('site.config.json: that is not a Google client ID');
  // Scripts only from the site itself, and connections only to Google.
  const policy = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src https://gmail.googleapis.com https://oauth2.googleapis.com; base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'; trusted-types 'none'";
  const head = `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${policy}">\n<meta name="referrer" content="no-referrer">`;
  await edit('index.html', ['<meta charset="utf-8">', `${head}\n<meta name="google-client-id" content="${id}">`]);
  await edit('signin.html', ['<meta charset="utf-8">', head]);
  await writeFile(`${out}/_headers`, ['/*', `  Content-Security-Policy: ${policy}; frame-ancestors 'none'`, '  X-Frame-Options: DENY', '  X-Content-Type-Options: nosniff', '  Referrer-Policy: no-referrer', '  Cross-Origin-Opener-Policy: same-origin', '  Cross-Origin-Resource-Policy: same-origin', '  Strict-Transport-Security: max-age=31536000', '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()', '  X-Robots-Tag: noindex', ''].join('\n'));
}
