import { $, el, fill, plural, button, when, toast, ask, closeButton, frame, link } from './ui.js';
import { BacklogView } from './backlog.js';
import { TownState } from './state.js';
import { Stage } from './stage.js';
import { PLACES, ORDER } from './places.js';
import { buildingsDialog, moveDialog } from './settings.js';
import { Door } from './door.js';
import { Feel } from './feel.js';
import { Herald } from './herald.js';
import { drawAlley, clues, rescueWithCare } from './detective.js';
import { LETTERS_PER_ORNAMENT, ornamentName } from './town.js';

// Set when the town runs inside Claude and uses the Gmail connection there.
const host = globalThis.mailTownHost ?? null;
let failed = false, demo = false, status = {}, stage = null, state, busy = false;
const feel = new Feel(host, (here, playing) => stage?.setMinstrel(here, playing));
let spamStatus = 'none', selected = null, letterIndex = 0, place = null, days = 1;

let account = null, quiet = false;
async function request(path, body, who = account) {
  const url = demo ? path + (path.includes('?') ? '&' : '?') + 'demo=1' : path;
  let res;
  const headers = { ...(body && { 'content-type': 'application/json' }), ...(door && { 'x-town-pass': door.pass, ...(who && { 'x-town-account': who }), ...(quiet && { 'x-town-quiet': '1' }) }) };
  try { res = await fetch(url, body ? { method: 'POST', headers, body: JSON.stringify(body) } : { headers }); }
  catch { throw new Error('Mail Town has stopped. Start it again from its folder.'); }
  const data = await res.json();
  if (!res.ok) { if (data.code === 'LOCKED' && door?.pass && !path.startsWith('/api/vault')) door.locked(); throw Object.assign(new Error(data.error), { code: data.code }); }
  return data;
}
/** Tied to one Gmail, so a move under way can never land in another after a switch. */
const apiFor = who => { const request_ = (p, b) => request(p, b, who); return {
  mail: d => request_(`/api/mail?days=${d ?? days}`),
  archive: ids => (demo ? null : request_('/api/archive', { ids })),
  restore: ids => (demo ? null : request_('/api/restore', { ids })),
  spam: () => request_('/api/spam'),
  rescue: ids => (demo ? null : request_('/api/rescue', { ids })),
  unrescue: ids => (demo ? null : request_('/api/unrescue', { ids })),
}; };

function trouble(e) {
  toast(e.message, true);
  if (e.code === 'SIGNED_OUT') { if (door) door.list('Google ended the sign-in for this Gmail. Remove it, or sign in to it again.').catch(() => {}); else { status.connected = false; if (mode === 'backlog') setMode('daily'); else draw(); } }
  if (e.code === 'READ_ONLY') askArchiving();
}

let mode = 'daily';
const backlog = new BacklogView({ request, trouble, stopVisiting, stage: () => stage, account: () => state.account, isDemo: () => demo, sound: name => { feel.sound.cue(name); if (PLACES[name]) feel.minstrel.at(name); feel.minstrel.ask(); }, town: () => state, wrong: (key, name) => moveDialog(state, key, name, () => moved()), may: () => demo || status.canArchive || (askArchiving(), false) });
function setMode(to) {
  if (mode === to) return;
  mode = to; selected = place = null; $('talk').hidden = true;
  if (mode === 'backlog') { $('days').hidden = $('box').hidden = true; backlog.enter(); } else { backlog.leave(); $('bar').hidden = $('connect').hidden = false; $('bar').max = LETTERS_PER_ORNAMENT; lookedAt = undefined; }
  draw();
}

/** Urgent first, then place by place: people and duties before offers. */
const ordered = () => state.visitors.sort((a, b) => b.urgent - a.urgent || ORDER.indexOf(a.role) - ORDER.indexOf(b.role) || b.latest - a.latest);
/** Fly to whoever is chosen, or back out to the whole town. */
let lookedAt = null;
function look() {
  const v = visitor(), where = place ?? (v ? (v.urgent ? 'urgent' : v.role) : null);
  if (where !== lookedAt) { lookedAt = where; if (where) stage?.focus(where); else stage?.whole(); }
}
/** Buildings follow the mail: size from how much came, the pile from what still waits. */
function facts() {
  const out = {};
  for (const role of ORDER) out[role] = { total: 0, waiting: 0, urgent: false };
  for (const m of state.mails) out[m.role].total++;
  for (const v of state.visitors) { out[v.role].waiting += v.mails.length; out[v.role].urgent ||= v.urgent; }
  for (const f of Object.values(out)) Object.assign(f, { level: f.total > 4 ? 3 : f.total > 1 ? 2 : 1, pile: Math.min(1, f.waiting / 12), state: f.urgent ? 'urgent' : f.total && !f.waiting ? 'clear' : null });
  if (out.stranger.total) out.stranger.pile = Math.min(1, state.alley.length / 12);
  return out;
}
/** Looks through spam in the background. A failure here never disturbs the daily mail. */
async function investigate() {
  if (state.hidden.has('stranger')) { spamStatus = 'none'; return; }
  const mine = state; spamStatus = 'looking';
  try { const done = await mine.loadSpam(); if (mine !== state || !done) return; spamStatus = done === 'unavailable' ? done : 'done'; }
  catch (e) { if (mine !== state) return; console.warn(e); spamStatus = 'failed'; }
  const good = state.alley.filter(m => m.verdict === 'genuine').length; state.fresh = [];
  if (good) toast(`The detective found ${plural(good, 'letter')} in spam that ${good === 1 ? 'looks' : 'look'} genuine`);
  draw();
}

/** New kinds of mail get a building. Say so, but not eleven times on the first visit. */
function announce(first) {
  const names = state.fresh.map(r => PLACES[r].place); state.fresh = [];
  if (!names.length) return;
  if (first) toast(`${plural(state.built.length, 'building')} for the mail you get. Change them under Buildings.`);
  else { feel.sound.cue('build'); toast(`New in town: ${names.join(', ')}`); }
}
function moved() { selected = place = null; if (mode === 'backlog') backlog.refresh(); draw(); }
function removeBuilding(role) {
  state.remove(role); selected = place = null; if (mode === 'backlog') backlog.refresh(); draw();
  toast(`${PLACES[role].place} removed. Bring it back under Buildings.`);
}

function rescue(mail) {
  if (!demo && !status.canArchive) return askArchiving();
  feel.sound.cue('rescue'); const home = PLACES[mail.guise.role].place;
  toast(`Rescued. It is in your inbox, and in town at: ${home}`);
  if (visitor()) handle([mail], ids => state.rescue(ids), null).catch(trouble); else state.rescue([mail.id]).catch(trouble);
}

const visitor = () => state.visitors.find(v => v.key === selected);

// ---- actions ----
function choose(key, focus = false) {
  selected = key; letterIndex = 0; place = null;
  const v = visitor(); if (v) { feel.sound.cue(v.guise ?? v.role); feel.minstrel.at(v.guise ?? v.role); feel.minstrel.ask(); }
  draw();
  if (focus) $('list').querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function step(by) {
  const all = ordered();
  if (!all.length) return;
  const at = all.findIndex(v => v.key === selected);
  choose(all[at < 0 ? 0 : (at + by + all.length) % all.length].key, true);
}
/** Runs an action, then moves on to whoever is next so a morning visit is quick. */
function handle(mails, act, exit) {
  const before = ordered(), at = before.findIndex(v => v.key === selected);
  stage?.sendTo(selected, exit);
  const grown = Math.floor(state.cleared / LETTERS_PER_ORNAMENT), done = act(mails.map(m => m.id));
  const after = ordered();
  if (!after.length) feel.sound.cue('clear'); else if (Math.floor(state.cleared / LETTERS_PER_ORNAMENT) > grown && ornamentName(grown)) feel.sound.cue('grow');
  feel.badge(after.length); if (after.length) feel.minstrel.ask();
  if (!after.some(v => v.key === selected)) { selected = after[Math.min(Math.max(at, 0), after.length - 1)]?.key ?? null; letterIndex = 0; }
  draw();
  $('list').querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  return done;
}
const keep = mails => { feel.sound.cue('keep'); handle(mails, ids => state.keep(ids), mails[0].role); toast(mails[0].role === 'stranger' ? 'Left in spam' : `Kept at the ${PLACES[mails[0].role].place}`); };
function archive(mails) {
  if (!demo && !status.canArchive) return askArchiving();
  feel.sound.cue('archive'); toast(`${plural(mails.length, 'letter')} archived`);
  handle(mails, ids => state.archive(ids), null).catch(trouble);
}
function archiveAll(v) {
  if (!demo && !status.canArchive) return askArchiving();
  ask(`Archive ${v.mails.length} letters from ${v.name}?`, ['They leave your inbox but stay in Gmail under All Mail. You can undo this.'], `Archive ${v.mails.length} letters`, () => archive(v.mails));
}
async function undo() {
  if (!state.canUndo) return;
  feel.sound.cue('undo');
  try { const s = await state.undo(); if (s) toast(`${plural(s.ids.length, 'letter')} back in line`); } catch (e) { trouble(e); }
}
function open(mail) {
  if (demo) return toast('This is a demo letter, so there is nothing to open.');
  const a = $('talk').querySelector('a[data-key=o]'); if (a) a.click(); else if (mail.gmailUrl) window.open(mail.gmailUrl, '_blank', 'noopener');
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
const askArchiving = () => ask('Let Mail Town move letters?', ['Mail Town can only read this Gmail right now. Google will ask you to let it make changes too.', 'Google’s wording is broad, but Mail Town only moves letters: out of the inbox, back in, or out of spam. It has no delete.'], 'Continue to Google', () => door?.signIn({ write: true, email: account }).catch(trouble));
const CONNECTORS = 'https://claude.ai/customize/connectors';
/** Claude decides which Gmail this page sees, so the change is made there. */
function changeAccount() {
  if (!host) return door.list().catch(trouble); // only the list: the town that is open stays as it is
  const d = $('dialog'), step = (n, ...kids) => el('li', {}, ...kids);
  fill(d, el('h2', { id: 'dialog-title', textContent: 'Change Gmail account' }), el('p', { textContent: `Open now: ${state.account}` }),
    el('p', { textContent: 'Claude keeps your Gmail sign-in, so the account is changed there:' }),
    el('ol', { className: 'howto' }, step(1, link('Open Claude’s connectors', null, CONNECTORS), ' and choose Gmail.'), step(2, 'Choose ', el('b', { textContent: 'Add another account' }), ', or disconnect Gmail and connect it with the other account.'), step(3, 'Come back here and press the button below. If Claude asks which Gmail to use, pick the one you want.')),
    el('p', { className: 'fine', textContent: 'Each account has its own town: buildings, kept letters and undo are never mixed.' }),
    el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Open the other Gmail', onclick: async () => { d.close(); const before = state.account; await openMine(); if (!demo) toast(state.account === before ? `Claude still shows ${before}` : `Now open: ${state.account}`, state.account === before); } }), el('button', { textContent: 'Cancel', onclick: () => d.close() })));
  d.showModal();
}
/** Inside Claude there is nothing to set up: one press, and Claude asks for permission. */
async function openMine() {
  if (busy) return;
  herald.leave();
  busy = true; draw(); $('waiting').textContent = 'Asking Claude for your Gmail…';
  try { await host.connect(); } catch (e) { busy = false; draw(); return ask('Your Gmail did not open', [e.message, e.detail ? `If it keeps happening, pass on this code: ${e.detail}` : ''].filter(Boolean), 'Try again', openMine); }
  busy = false; status.connected = status.canArchive = true;
  if (mode === 'backlog') setMode('daily');
  await start(false);
}
function connect() {
  if (host) return demo ? openMine() : ask('Close your mail?', ['The town goes back to demo letters. Nothing changes in Gmail, and you can open your mail again at any time.'], 'Close my mail', async () => { await request('/api/disconnect', {}); status.connected = false; start(true); });
  return demo ? door.enter().catch(trouble) : door.lock();
}

// ---- drawing ----
function draw() {
  $('account').textContent = demo ? 'Demo letters. None of this is real mail.' : state.account ?? 'Not connected';
  $('change').hidden = demo;
  $('modes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  if (mode === 'backlog') return backlog.draw();
  const all = ordered(), letters = all.reduce((n, v) => n + v.mails.length, 0);
  if (selected && !visitor()) selected = null;
  $('waiting').textContent = busy ? 'Opening the gate…' : letters ? `${plural(all.length, 'visitor')}, ${plural(letters, 'letter')}` : failed ? 'Your letters could not be loaded.' : 'All quiet. Nobody is waiting.';
  $('days').hidden = demo;
  $('days').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.days) === days)));
  const boxes = state.boxes, pickBox = $('box'); pickBox.hidden = boxes.length < 2;
  pickBox.replaceChildren(el('option', { value: '', textContent: 'All mailboxes' }), ...boxes.map(b => el('option', { value: b, textContent: b }))); pickBox.value = state.box ?? '';
  let group = null;
  $('list').replaceChildren(...all.flatMap(v => {
    const b = el('button', { className: v.urgent ? 'urgent' : '', onclick: () => choose(v.key) }, el('b', { textContent: v.name }), el('i', { textContent: v.urgent ? 'Urgent' : v.mails.length > 1 ? v.mails.length : '' }), el('span', { textContent: v.mails[0].subject }));
    if (v.key === selected) b.setAttribute('aria-current', 'true');
    const name = v.urgent ? 'Urgent' : PLACES[v.role].place, head = name !== group && el('li', { className: 'head', textContent: name });
    group = name;
    return [head, el('li', {}, b)].filter(Boolean);
  }));
  if (state.more) $('list').append(el('li', {}, el('p', { textContent: 'Showing the newest 100 letters. Clear some, then reload for more.' })));
  const next = ornamentName(Math.floor(state.cleared / LETTERS_PER_ORNAMENT)), left = LETTERS_PER_ORNAMENT - state.cleared % LETTERS_PER_ORNAMENT;
  $('growth').textContent = next ? `${next} in ${plural(left, 'letter')}` : `Town complete. ${plural(state.cleared, 'letter')} handled.`;
  $('bar').value = next ? state.cleared % LETTERS_PER_ORNAMENT : LETTERS_PER_ORNAMENT;
  $('connect').textContent = demo ? (status.connected ? 'Open my mail' : 'Open my Gmail') : status.connected ? (host ? 'Close my mail' : door.closeLabel ?? 'Lock') : 'Connect Gmail';
  $('connect').className = demo || !status.connected ? 'main' : '';
  $('undo').disabled = !state.canUndo;
  stage?.build(state.built); stage?.select(selected); stage?.sync(all); stage?.setPlaces(facts()); stage?.town.setGrowth(state.cleared); look();
  if (place) drawPlace(); else drawLetter();
  stage?.setCover($('talk').hidden ? 0 : $('talk').offsetHeight + 20);
}
function drawLetter() {
  const v = visitor(), box = $('talk');
  box.hidden = !v;
  if (!v) return;
  letterIndex = Math.min(letterIndex, v.mails.length - 1);
  const mail = v.mails[letterIndex], cast = PLACES[v.role], who = PLACES[v.guise ?? v.role].who, body = el('p', { textContent: mail.snippet || 'No preview for this letter.' });
  const move = by => { letterIndex = (letterIndex + by + v.mails.length) % v.mails.length; draw(); };
  fill(box, closeButton(() => { selected = place = null; draw(); }), frame(stage, v),
    el('div', { className: 'who' }, el('span', {}, el('b', { textContent: v.name }), ` ${who}`), el('span', { textContent: when(mail.date) })),
    el('p', { className: 'hello', textContent: mail.urgent ? 'This one cannot wait.' : cast.hello }),
    el('h3', { textContent: mail.subject }), body, mail.box && state.account && mail.box !== state.account.toLowerCase() && el('p', { className: 'fine', textContent: `Sent to ${mail.box}` }), v.role === 'stranger' && clues(mail.clues),
    v.mails.length > 1 && el('div', { className: 'steps' }, el('button', { textContent: 'Previous', onclick: () => move(-1) }), el('span', { textContent: `Letter ${letterIndex + 1} of ${v.mails.length}` }), el('button', { textContent: 'Next', onclick: () => move(1) })),
    el('div', { className: 'row' },
      v.role === 'stranger' && button('Rescue', 'R', () => rescue(mail), 'main'), mail.secret && el('button', { textContent: 'Show code', onclick: () => reveal(mail, body) }),
      v.role !== 'stranger' && button('Archive', 'A', () => archive([mail]), 'main'), button(v.role === 'stranger' ? 'Leave in spam' : 'Keep', 'K', () => keep([mail])), mail.gmailUrl ? link('Open in Gmail', 'O', mail.gmailUrl) : button('Open in Gmail', 'O', () => open(mail)),
      mail.unsubscribe && button('Stop visiting', null, () => stopVisiting(mail.from.name || mail.from.email, mail.unsubscribe)),
      v.role !== 'stranger' && button('Wrong building?', null, () => moveDialog(state, state.keyOf(mail), v.name, moved), 'quiet'),
      v.role !== 'stranger' && v.mails.length > 1 && button(`Archive all ${v.mails.length}`, null, () => archiveAll(v))));
}
function drawPlace() {
  if (place === 'stranger') { $('talk').hidden = false; return drawAlley($('talk'), { stage, letters: state.alley, status: spamStatus, close: () => { place = null; draw(); }, rescue, leave: m => { state.keep([m.id]); toast('Left in spam'); }, open, remove: () => removeBuilding('stranger') }); }
  const p = PLACES[place], kept = state.keptMails(place), box = $('talk'), total = el('div'), line = ordered().filter(v => v.role === place);
  box.hidden = false;
  fill(box, closeButton(() => { selected = place = null; draw(); }), el('h3', { textContent: p.place }), el('p', { textContent: p.about }), total,
    line.length && el('div', { className: 'row' }, ...line.slice(0, 8).map(v => button(v.name, null, () => choose(v.key, true)))),
    kept.length ? el('ul', {}, ...kept.map(m => el('li', {}, m.gmailUrl ? el('a', { href: m.gmailUrl, target: '_blank', rel: 'noopener', textContent: m.subject }) : m.subject))) : el('p', { textContent: 'Letters you keep will wait here.' }),
    el('div', { className: 'row' }, button('Remove this building', null, () => removeBuilding(place), 'quiet')));
  if (place === 'driver') {
    total.textContent = 'Adding up this month…';
    request('/api/receipts').then(r => {
      const sums = Object.entries(r.totals).map(([c, n]) => `${c} ${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`).join(' + ');
      total.replaceChildren(el('div', { className: 'big', textContent: sums || 'Nothing yet' }), el('p', { textContent: `This month, from ${plural(r.counted, 'Uber receipt')}.${r.unread ? ` ${plural(r.unread, 'receipt')} had no readable total.` : ''}` }));
    }).catch(e => { total.textContent = e.message; });
  }
}

// ---- start ----
/** On your own computer, choices are kept in the vault, not in the browser. */
let prefs = null, unsaved = null;
function drawer(who, mine) { return { getItem: () => mine, setItem: (k, v) => { mine = v; clearTimeout(unsaved?.timer); const save = () => { unsaved = null; return request('/api/prefs', { prefs: v }, who).catch(e => console.warn(e.message)); }; unsaved = { save, timer: setTimeout(save, 500) }; } }; }
/** Finishes what is under way before another Gmail, the lock, or Google's page. */
async function finish() { feel.stop(); const last = state; if (last) { await last.queue; last.persist = false; } if (unsaved) { clearTimeout(unsaved.timer); await unsaved.save(); } }
const door = host ? null : new (globalThis.mailTownDoor ?? Door)({
  request: (p, b) => { const was = demo; demo = false; try { return request(p, b); } finally { demo = was; } },
  leave: finish,
  shut: () => { account = prefs = null; clearTimeout(unsaved?.timer); unsaved = null; status = {}; herald.leave(); if (mode === 'backlog') setMode('daily'); backlog.reset(); start(true); },
  open: async s => { await finish(); if (mode === 'backlog') setMode('daily'); backlog.reset(); status = s; account = s.current; prefs = null; demo = false; try { prefs = (await request('/api/prefs')).prefs; } catch (e) { if (e.code !== 'LOCKED') { door.shut(); trouble(e); } return; } await start(false); }, // choices are written before they are read again, and a town never opens with blank ones
});
async function start(useDemo) {
  $('talk').hidden = true; fill($('talk')); // no letter of the last town may stay in the page, even unseen
  demo = useDemo; selected = place = null; busy = true; failed = false;
  if (state) state.persist = false; // a late answer to the last town may not save over this one
  state = new TownState({ api: apiFor(demo ? null : account), storage: door && !demo ? drawer(account, prefs) : { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }, persist: !demo, onChange: () => draw() });
  draw();
  try { await state.load(); } catch (e) { busy = false; failed = true; draw(); return trouble(e); }
  busy = false; announce(true); investigate();
  stage?.town.setGrowth(state.cleared, true);
  draw();
  if (demo) feel.stop(); else feel.watch(lookForMail);
}
const cover = () => ($('talk').hidden ? 0 : $('talk').offsetHeight + 24);
/** The sender comes in person to say that a letter is here. */
const herald = new Herald({ ring: i => feel.sound.ring(i), peal: t => feel.sound.peal(t), read: v => { if (v.key == null) return; if (mode === 'backlog') setMode('daily'); if (state.visitors.some(x => x.key === v.key)) choose(v.key, true); } });
function callFor(mail, text) {
  const v = state.visitors.find(x => x.mails.some(m => m.id === mail.id)); if (v) herald.call(v, text, cover());
}
function sample() {
  const v = visitor() ?? ordered().find(x => x.role === 'friend') ?? ordered()[0];
  herald.call(v ?? { key: null, name: 'Nila', role: 'friend', latest: 0 }, `New letter from ${v?.name ?? 'Nila'}`, cover());
}
async function checkNow() {
  toast('Looking for new mail…');
  try { const n = await lookForMail(); toast(n ? `${plural(n, 'new letter')} came in` : 'No new mail since the last look'); } catch (e) { trouble(e); }
}
async function lookForMail() {
  if (busy || demo) return 0;
  const mine = state; quiet = document.hidden || !document.hasFocus(); let news; try { news = await mine.refresh(days); } finally { quiet = false; }
  if (mine.switched && mine === state && host) { await openMine(); toast(`Now open: ${state.account}`); return 0; }
  if (mine !== state || !news.length) return 0;
  announce(false); feel.arrived(news, state.visitors.length, callFor);
  return news.length;
}

try { stage = new Stage({ canvas: $('scene'), labels: $('labels'), onPick: v => (mode === 'backlog' ? backlog.choose(v.pick, true) : choose(v.key, true)), onPlace: role => { if (mode === 'backlog') return backlog.filter(role); place = role; selected = null; feel.minstrel.at(role); feel.minstrel.ask(); draw(); }, onMinstrel: () => feel.minstrel.ask(4) }); feel.label(); }
catch (e) { console.error(e); toast('This browser cannot draw the town, but the waiting list still works.', true); }

$('nearer').onclick = () => stage?.zoom(.75); $('farther').onclick = () => stage?.zoom(1.33);
$('whole').onclick = () => { if (mode === 'backlog') { backlog.selected = backlog.crowd = null; backlog.draw(); } else { selected = place = null; draw(); } stage?.whole(); };
$('buildings').onclick = () => buildingsDialog(state, { work: job => { state.work(job); state.fresh = []; moved(); }, remove: removeBuilding, back: role => { state.bringBack(role); state.fresh = []; if (role === 'stranger') investigate(); if (mode === 'backlog') backlog.refresh(); draw(); } });
$('box').onchange = () => { state.box = $('box').value || null; selected = place = null; draw(); };
$('change').onclick = changeAccount;
// Someone back from another tab may have changed the account there, or have mail waiting.
let looked = 0;
addEventListener('visibilitychange', () => { if (document.hidden || demo || busy || $('dialog').open || Date.now() - looked < 20_000) return; looked = Date.now(); lookForMail().catch(e => console.warn(e)); });
$('sound').onclick = () => feel.dialog(sample, demo ? null : checkNow);
$('undo').onclick = () => (mode === 'backlog' ? backlog.undo() : undo());
$('connect').onclick = () => (mode === 'backlog' ? backlog.scan(!['stopped', 'paused'].includes(backlog.data.phase)) : connect());
$('modes').onclick = e => { if (e.target.dataset.mode && !busy) setMode(e.target.dataset.mode); };
$('days').onclick = async e => {
  const d = Number(e.target.dataset.days); if (!d || busy) return;
  const old = days; days = d; busy = true; selected = null; draw();
  try { await state.load(d); failed = false; announce(false); investigate(); } catch (err) { days = old; trouble(err); }
  busy = false; draw();
};
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || busy || $('dialog').open) return;
  const v = visitor(), mail = v?.mails[letterIndex], key = e.key.toLowerCase();
  if (key === 'm') return feel.mute();
  const act = mode === 'backlog' ? backlog.key(key) : { z: undo, n: () => step(1), p: () => step(-1), arrowdown: () => step(1), arrowup: () => step(-1), escape: () => { selected = place = null; draw(); }, ...(mail && { ...(v.role === 'stranger' ? { r: () => rescue(mail) } : { a: () => archive([mail]) }), k: () => keep([mail]), o: () => open(mail) }) }[key];
  if (act) { e.preventDefault(); act(); }
});

const back = new URLSearchParams(location.search).get('signin');
if (back) history.replaceState(null, '', '/');
if (host) {
  await start(true);
  host.offerInstall($('install'));
  if (host.remembered) openMine();
} else {
  let first = {}; try { first = await door.request('/api/status'); } catch (e) { toast(e.message, true); }
  if (!(first.gate === 'open' && first.connected)) await start(true); // an open town goes straight to your own mail
  if (first.gate && first.gate !== 'new') await door.enter({ ask: first.gate !== 'open' || !back || back === 'done' }).catch(trouble);
  let told = 0; const awake = () => { if (!demo && Date.now() - told > 60_000) { told = Date.now(); request('/api/awake', {}).catch(() => {}); } };
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, awake);
}
if (back && back !== 'done') toast(back === 'cancelled' ? 'Google sign-in was cancelled.' : back === 'NO_SCOPE' ? 'Gmail access was not ticked on the Google page. Sign in again and tick the box.' : back === 'API_OFF' ? 'The Gmail API is not switched on in your Google project yet. Press Enable on its page, wait a few minutes, and sign in again.' : 'Google sign-in did not finish. Please try again.', true);
