import { $, el, fill, button, toast } from './ui.js';
import { PLACES, ORDER } from './places.js';
import { PROFESSIONS } from '../../shared/professions.js';
import { moveKeys } from '../../shared/visitors.js';

const close = () => $('dialog').close();
const show = (...kids) => { const d = $('dialog'); fill(d, ...kids); if (!d.open) d.showModal(); };

/** Every kind of building, with one button each. */
export function buildingsDialog(state, { remove, back, work }) {
  const counts = {};
  for (const m of state.mails) if (!state.kept.has(m.id) && !state.away.has(m.id)) counts[m.role] = (counts[m.role] ?? 0) + 1;
  const again = () => buildingsDialog(state, { remove, back, work });
  const line = (role, label, act) => { const p = PLACES[role], b = button(label, null, () => { act(role); again(); }); b.setAttribute('aria-label', `${label} ${p.place}`); return el('li', {}, el('div', {}, el('b', { textContent: p.place }), counts[role] && el('i', { textContent: counts[role] }), el('span', { textContent: p.about })), b); };
  const part = (title, roles, label, act) => roles.length && el('section', {}, el('h3', { textContent: title }), el('ul', { className: 'places' }, ...roles.map(r => line(r, label, act))));
  const standing = ORDER.filter(r => state.built.includes(r)), gone = ORDER.filter(r => state.hidden.has(r)), later = ORDER.filter(r => !state.seen.has(r) && !state.hidden.has(r));
  const job = el('select', { id: 'job', onchange: () => { work(job.value); again(); $('job').focus(); } }, ...Object.entries(PROFESSIONS).map(([k, p]) => el('option', { value: k, textContent: p.label })));
  job.value = state.profession;
  show(el('h2', { id: 'dialog-title', textContent: 'Buildings' }), el('p', { textContent: 'A building appears when that kind of mail arrives. Remove any you do not want: your mail stays safe in Gmail, and urgent letters still come to the piazza.' }),
    el('label', { className: 'job' }, el('b', { textContent: 'What do you do? (optional)' }), job, el('span', { textContent: PROFESSIONS[state.profession]?.note ?? '' })),
    part('In your town', standing, 'Remove', remove), part('Removed', gone, 'Bring back', back), part('Not needed yet', later, 'Build now', back),
    el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Done', onclick: close })));
}

/** Moves a sender to another building, for good. */
export function moveDialog(state, key, name, done) {
  const { company, domain } = moveKeys(key);
  show(el('h2', { id: 'dialog-title', textContent: `Where does ${name} belong?` }), el('p', { textContent: `Mail Town will remember. ${company ? `Choosing the Guild Hall moves everyone at ${domain}, as your work.` : ''}` }),
    el('div', { className: 'choices' }, ...ORDER.filter(r => r !== 'stranger').map(r => el('button', { onclick: () => { const whole = state.move(key, r); state.fresh = []; close(); done(); toast(whole ? `Everyone at ${whole} now goes to the ${PLACES[r].place}` : `${name} now goes to: ${PLACES[r].place}`); } }, el('b', { textContent: PLACES[r].place }), el('span', { textContent: PLACES[r].about })))),
    el('div', { className: 'row' }, el('button', { textContent: 'Cancel', onclick: close })));
}
