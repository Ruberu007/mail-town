import { $, el, fill, plural, button, when, toast, ask, closeButton } from './ui.js';
import { BacklogView } from './backlog.js';
import { TownState } from './state.js';
import { Stage } from './stage.js';
import { PLACES } from './places.js';
import { LETTERS_PER_ORNAMENT, ornamentName } from './town.js';

let failed = false, demo = false, status = {}, stage = null, state, busy = false;
let selected = null, letterIndex = 0, place = null, days = 1;

async function request(path, body) {
  const url = demo ? path + (path.includes('?') ? '&' : '?') + 'demo=1' : path;
  let res;
  try { res = await fetch(url, body ? { method: 'POST', headers: { 'x-mail-town': '1', 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}); }
  catch { throw new Error('Mail Town has stopped. Start it again in the terminal with npm start.'); }
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error), { code: data.code });
  return data;
}
const api = {
  mail: d => request(`/api/mail?days=${d ?? days}`),
  archive: ids => (demo ? null : request('/api/archive', { ids })),
  restore: ids => (demo ? null : request('/api/restore', { ids })),
};

function trouble(e) {
  toast(e.message, true);
  if (e.code === 'SIGNED_OUT') { status.connected = false; if (mode === 'backlog') setMode('daily'); else draw(); }
  if (e.code === 'READ_ONLY') askArchiving();
}

let mode = 'daily';
const backlog = new BacklogView({ request, trouble, stopVisiting, stage: () => stage, account: () => state.account, isDemo: () => demo, may: () => demo || status.canArchive || (askArchiving(), false) });
function setMode(to) {
  if (mode === to) return;
  mode = to; selected = place = null; $('talk').hidden = true;
  if (mode === 'backlog') { $('days').hidden = true; backlog.enter(); } else { backlog.leave(); $('bar').hidden = $('connect').hidden = false; $('bar').max = LETTERS_PER_ORNAMENT; greet(); }
  draw();
}

/** Wide screens open on the first visitor; phones keep the town in view. */
function greet() { if (matchMedia('(min-width: 761px)').matches) selected = state.visitors[0]?.key ?? null; }

const visitor = () => state.visitors.find(v => v.key === selected);

// ---- actions ----
function choose(key, focus = false) {
  selected = key; letterIndex = 0; place = null;
  draw();
  if (focus) $('list').querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function step(by) {
  const all = state.visitors;
  if (!all.length) return;
  const at = all.findIndex(v => v.key === selected);
  choose(all[at < 0 ? 0 : (at + by + all.length) % all.length].key, true);
}
/** Runs an action, then moves on to whoever is next so a morning visit is quick. */
function handle(mails, act, exit) {
  const before = state.visitors, at = before.findIndex(v => v.key === selected);
  stage?.sendTo(selected, exit);
  const done = act(mails.map(m => m.id));
  const after = state.visitors;
  if (!after.some(v => v.key === selected)) { selected = after[Math.min(Math.max(at, 0), after.length - 1)]?.key ?? null; letterIndex = 0; }
  draw();
  $('list').querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  return done;
}
const keep = mails => { handle(mails, ids => state.keep(ids), mails[0].role); toast(`Kept at the ${PLACES[mails[0].role].place}`); };
function archive(mails) {
  if (!demo && !status.canArchive) return askArchiving();
  toast(`${plural(mails.length, 'letter')} archived`);
  handle(mails, ids => state.archive(ids), null).catch(trouble);
}
function archiveAll(v) {
  if (!demo && !status.canArchive) return askArchiving();
  ask(`Archive ${v.mails.length} letters from ${v.name}?`, ['They leave your inbox but stay in Gmail under All Mail. You can undo this.'], `Archive ${v.mails.length} letters`, () => archive(v.mails));
}
async function undo() {
  if (!state.canUndo) return;
  try { const s = await state.undo(); if (s) toast(`${plural(s.ids.length, 'letter')} back in line`); } catch (e) { trouble(e); }
}
function open(mail) {
  if (demo) return toast('This is a demo letter, so there is nothing to open.');
  window.open(mail.gmailUrl, '_blank', 'noopener');
}
function stopVisiting(name, link) {
  ask(`Stop ${name} from visiting?`,
    demo ? ['With real mail, this opens the sender’s own unsubscribe page in a new tab.']
      : [`This opens the sender’s unsubscribe page at ${new URL(link).hostname}. Finish there. Until you do, their mail keeps coming.`],
    demo ? 'Got it' : 'Open unsubscribe page', () => { if (!demo) window.open(link, '_blank', 'noopener,noreferrer'); });
}
async function reveal(mail, target) {
  try { target.textContent = (await request(`/api/reveal?id=${mail.id}`)).text; } catch (e) { trouble(e); }
}

// ---- dialogs ----
const askArchiving = () => ask('Turn on archiving?', ['Mail Town can only read your mail right now. Google will ask you to let it make changes too.', 'Google’s wording is broad, but Mail Town only ever moves letters out of the inbox or back in. It has no delete.'], 'Continue to Google', () => { location.href = '/auth/start?write=1'; });
function connect() {
  if (status.connected && !demo) return ask('Disconnect Gmail?', ['Your sign-in is removed from this computer. Nothing changes in Gmail.'], 'Disconnect', async () => { try { await request('/api/disconnect', {}); location.reload(); } catch (e) { trouble(e); } });
  if (status.connected) return start(false);
  if (status.configured) { location.href = '/auth/start'; return; }
  ask('Connect your Gmail', ['Google needs you to create your own free key once. It takes about ten minutes, and the README has every step.', 'When you have the file, save it as data/google-client.json in the Mail Town folder, then reload this page.'], null);
}

// ---- drawing ----
function draw() {
  $('account').textContent = demo ? 'Demo letters. None of this is real mail.' : state.account ?? 'Not connected';
  $('modes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  if (mode === 'backlog') return backlog.draw();
  const all = state.visitors, letters = all.reduce((n, v) => n + v.mails.length, 0);
  if (selected && !visitor()) selected = null;
  $('waiting').textContent = busy ? 'Opening the gate…' : letters ? `${plural(all.length, 'visitor')}, ${plural(letters, 'letter')}` : failed ? 'Your letters could not be loaded.' : 'All quiet. Nobody is waiting.';
  $('days').hidden = demo;
  $('days').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.days) === days)));
  $('list').replaceChildren(...all.map(v => {
    const b = el('button', { className: v.urgent ? 'urgent' : '', onclick: () => choose(v.key) }, el('b', { textContent: v.name }), el('i', { textContent: v.urgent ? 'Urgent' : v.mails.length > 1 ? v.mails.length : '' }), el('span', { textContent: v.mails[0].subject }));
    if (v.key === selected) b.setAttribute('aria-current', 'true');
    return el('li', {}, b);
  }));
  if (state.more) $('list').append(el('li', {}, el('p', { textContent: 'Showing the newest 100 letters. Clear some, then reload for more.' })));
  const next = ornamentName(Math.floor(state.cleared / LETTERS_PER_ORNAMENT)), left = LETTERS_PER_ORNAMENT - state.cleared % LETTERS_PER_ORNAMENT;
  $('growth').textContent = next ? `${next} in ${plural(left, 'letter')}` : `Town complete. ${plural(state.cleared, 'letter')} handled.`;
  $('bar').value = next ? state.cleared % LETTERS_PER_ORNAMENT : LETTERS_PER_ORNAMENT;
  $('connect').textContent = demo ? (status.connected ? 'Open my mail' : 'Connect Gmail') : status.connected ? 'Disconnect' : 'Connect Gmail';
  $('connect').className = demo || !status.connected ? 'main' : '';
  $('undo').disabled = !state.canUndo;
  stage?.select(selected); stage?.sync(all); stage?.town.setLitter(letters); stage?.town.setHeap(0); stage?.town.setGrowth(state.cleared);
  if (place) drawPlace(); else drawLetter();
  stage?.setCover($('talk').hidden ? 0 : $('talk').offsetHeight + 20);
}
function drawLetter() {
  const v = visitor(), box = $('talk');
  box.hidden = !v;
  if (!v) return;
  letterIndex = Math.min(letterIndex, v.mails.length - 1);
  const mail = v.mails[letterIndex], cast = PLACES[v.role], body = el('p', { textContent: mail.snippet || 'No preview for this letter.' });
  const move = by => { letterIndex = (letterIndex + by + v.mails.length) % v.mails.length; draw(); };
  fill(box, closeButton(() => { selected = place = null; draw(); }),
    el('div', { className: 'who' }, el('span', {}, el('b', { textContent: v.name }), ` ${cast.who}`), el('span', { textContent: when(mail.date) })),
    el('p', { className: 'hello', textContent: mail.urgent ? 'This one cannot wait.' : cast.hello }),
    el('h3', { textContent: mail.subject }), body,
    v.mails.length > 1 && el('div', { className: 'steps' }, el('button', { textContent: 'Previous', onclick: () => move(-1) }), el('span', { textContent: `Letter ${letterIndex + 1} of ${v.mails.length}` }), el('button', { textContent: 'Next', onclick: () => move(1) })),
    el('div', { className: 'row' },
      mail.secret && el('button', { textContent: 'Show code', onclick: () => reveal(mail, body) }),
      button('Archive', 'A', () => archive([mail]), 'main'), button('Keep', 'K', () => keep([mail])), button('Open in Gmail', 'O', () => open(mail)),
      mail.unsubscribe && button('Stop visiting', null, () => stopVisiting(mail.from.name || mail.from.email, mail.unsubscribe)),
      v.mails.length > 1 && button(`Archive all ${v.mails.length}`, null, () => archiveAll(v))));
}
function drawPlace() {
  const p = PLACES[place], kept = state.keptMails(place), box = $('talk'), total = el('div');
  box.hidden = false;
  fill(box, closeButton(() => { selected = place = null; draw(); }), el('h3', { textContent: p.place }), el('p', { textContent: p.about }), total,
    kept.length ? el('ul', {}, ...kept.map(m => el('li', {}, m.gmailUrl ? el('a', { href: m.gmailUrl, target: '_blank', rel: 'noopener', textContent: m.subject }) : m.subject))) : el('p', { textContent: 'Letters you keep will wait here.' }));
  if (place === 'driver') {
    total.textContent = 'Adding up this month…';
    request('/api/receipts').then(r => {
      const sums = Object.entries(r.totals).map(([c, n]) => `${c} ${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`).join(' + ');
      total.replaceChildren(el('div', { className: 'big', textContent: sums || 'Nothing yet' }), el('p', { textContent: `This month, from ${plural(r.counted, 'Uber receipt')}.${r.unread ? ` ${plural(r.unread, 'receipt')} had no readable total.` : ''}` }));
    }).catch(e => { total.textContent = e.message; });
  }
}

// ---- start ----
async function start(useDemo) {
  demo = useDemo; selected = place = null; busy = true; failed = false;
  state = new TownState({ api, storage: { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }, persist: !demo, onChange: () => draw() });
  draw();
  try { await state.load(); } catch (e) { busy = false; failed = true; draw(); return trouble(e); }
  busy = false;
  stage?.town.setGrowth(state.cleared, true);
  greet();
  draw();
}

try { stage = new Stage({ canvas: $('scene'), labels: $('labels'), onPick: v => (mode === 'backlog' ? backlog.choose(v.pick, true) : choose(v.key, true)), onPlace: role => { if (mode === 'backlog') return backlog.filter(role); place = role; selected = null; draw(); } }); }
catch (e) { console.error(e); toast('This browser cannot draw the town, but the waiting list still works.', true); }

$('undo').onclick = () => (mode === 'backlog' ? backlog.undo() : undo());
$('connect').onclick = () => (mode === 'backlog' ? backlog.scan(backlog.data.phase !== 'stopped') : connect());
$('modes').onclick = e => { if (e.target.dataset.mode && !busy) setMode(e.target.dataset.mode); };
$('days').onclick = async e => {
  const d = Number(e.target.dataset.days); if (!d || busy) return;
  const old = days; days = d; busy = true; selected = null; draw();
  try { await state.load(d); failed = false; } catch (err) { days = old; trouble(err); }
  busy = false; draw();
};
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || busy || $('dialog').open) return;
  const v = visitor(), mail = v?.mails[letterIndex], key = e.key.toLowerCase();
  const act = mode === 'backlog' ? backlog.key(key) : { z: undo, n: () => step(1), p: () => step(-1), arrowdown: () => step(1), arrowup: () => step(-1), escape: () => { selected = place = null; draw(); }, ...(mail && { a: () => archive([mail]), k: () => keep([mail]), o: () => open(mail) }) }[key];
  if (act) { e.preventDefault(); act(); }
});

const back = new URLSearchParams(location.search).get('signin');
if (back) history.replaceState(null, '', '/');
try { status = await request('/api/status'); } catch (e) { toast(e.message, true); }
await start(!status.connected);
if (back && back !== 'done') toast(back === 'cancelled' ? 'Google sign-in was cancelled.' : back === 'NO_SCOPE' ? 'Gmail access was not ticked on the Google page. Connect again and tick the box.' : 'Google sign-in did not finish. Please try again.', true);
