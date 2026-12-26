import { el, fill, button, link, when, ask, closeButton, frame } from './ui.js';

const SIGN = { good: '✓', bad: '✕', odd: '?' };
const WORD = { good: 'In its favour: ', bad: 'Against it: ', odd: 'Doubtful: ' };
export const clues = list => el('ul', { className: 'clues' }, ...list.map(c => { const mark = el('span', { textContent: SIGN[c.sign] }); mark.setAttribute('aria-hidden', 'true'); return el('li', { className: c.sign }, mark, el('div', {}, el('span', { className: 'sr', textContent: WORD[c.sign] }), c.text)); }));

const PARTS = [['genuine', 'Looks genuine'], ['unsure', 'Not sure'], ['scam', 'Keep out']];

/** Rescuing against the detective's advice needs a second thought. */
export function rescueWithCare(mail, act) {
  if (mail.verdict === 'genuine') return act();
  ask(mail.verdict === 'scam' ? 'The detective advises against this' : 'The detective is not sure', [`${mail.from.name || mail.from.email} writes from ${mail.from.email}.`, 'Rescuing moves the letter to your inbox. Do not open its links or attachments unless you know this sender.'], 'Rescue it anyway', act);
}

/** The detective's report on everything in the alley. */
export function drawAlley(box, { stage, letters, status, close, rescue, leave, open, remove }) {
  const one = m => el('li', {},
    el('div', { className: 'who' }, el('span', {}, el('b', { textContent: m.from.name || m.from.email }), ` ${m.from.name ? m.from.email : ''}`), el('span', { textContent: when(m.date) })),
    el('p', { textContent: m.subject }), clues(m.clues),
    el('div', { className: 'row' }, button('Rescue', null, () => rescueWithCare(m, () => rescue(m)), m.verdict === 'genuine' ? 'main' : ''), button('Leave in spam', null, () => leave(m)), m.gmailUrl ? link('Look in Gmail', null, m.gmailUrl, 'quiet') : button('Look in Gmail', null, () => open(m), 'quiet')));
  const part = ([verdict, title]) => {
    const list = letters.filter(m => m.verdict === verdict);
    if (!list.length) return null;
    const items = el('ul', { className: 'suspects' }, ...list.map(one)), head = `${title} (${list.length})`;
    return verdict === 'genuine' ? el('section', {}, el('h4', { textContent: head }), items) : el('details', {}, el('summary', { textContent: head }), items);
  };
  const told = status === 'looking' ? 'The detective is checking your spam…' : status === 'unavailable' ? 'Claude’s Gmail connection does not show the spam folder, so the detective cannot work here. He does in the version you install on your computer.' : status === 'failed' ? 'The detective could not look at your spam just now.' : letters.length ? `The detective checked ${letters.length === 1 ? 'one letter' : `${letters.length} letters`} from the last 30 days, without opening any.` : 'Nothing suspicious is waiting here.';
  fill(box, closeButton(close), frame(stage, { role: 'detective', name: 'Detective', latest: 0, urgent: false }), el('h3', { textContent: 'Dark alley' }), el('p', { textContent: told }),
    letters.length && el('p', { className: 'fine', textContent: 'Gmail deletes spam after 30 days. The detective can be wrong, so look before you trust.' }),
    el('div', { className: 'cases' }, ...PARTS.map(part).filter(Boolean)), el('div', { className: 'row' }, button('Remove this building', null, remove, 'quiet')));
}
