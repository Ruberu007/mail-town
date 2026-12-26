export const $ = id => document.getElementById(id);
/** Small element builder. Text always goes in as text, never as HTML. */
export function el(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
}
/** Replace children, skipping anything conditional that was false. */
export const fill = (box, ...kids) => box.replaceChildren(...kids.filter(Boolean));
export const plural = (n, word) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;
export const button = (text, key, onclick, className = '') => el('button', { className, onclick }, text, key && el('kbd', { textContent: key }));
export const when = date => new Intl.DateTimeFormat(undefined, Date.now() - date < 20 * 3600e3 ? { timeStyle: 'short' } : Date.now() - date < 300 * 86400e3 ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
/** A real link that looks like a button. Some apps block pages from opening windows any other way. */
export const link = (text, key, href, className = '') => { const a = el('a', { className: 'btn ' + className, href, target: '_blank', rel: 'noopener noreferrer' }, text, key && el('kbd', { textContent: key })); if (key) a.dataset.key = key.toLowerCase(); return a; };

let timer;
export function toast(text, bad = false) {
  const t = $('toast');
  t.textContent = text; t.className = bad ? 'bad' : ''; t.hidden = false;
  clearTimeout(timer); timer = setTimeout(() => { t.hidden = true; }, bad ? 8000 : 3000);
}
export function ask(title, lines, yes, act) {
  const d = $('dialog');
  fill(d, el('h2', { id: 'dialog-title', textContent: title }), ...lines.map(l => el('p', { textContent: l })),
    el('div', { className: 'row' }, yes && el('button', { className: 'main', autofocus: true, textContent: yes, onclick: () => { d.close(); act(); } }), el('button', { textContent: yes ? 'Cancel' : 'Close', onclick: () => d.close() })));
  d.showModal();
}
export function closeButton(onclick) { const b = el('button', { className: 'close', textContent: '×', onclick }); b.setAttribute('aria-label', 'Close'); return b; }

const painted = new Map();
/** The visitor's portrait in a gilt frame. */
export function frame(stage, visitor) {
  if (!stage) return null;
  const key = `${visitor.role}|${visitor.name}|${visitor.urgent}`;
  if (!painted.has(key)) { const c = document.createElement('canvas'); stage.portrait(visitor, c); painted.set(key, c); if (painted.size > 60) painted.delete(painted.keys().next().value); }
  const box = el('div', { className: 'frame' }, painted.get(key)); box.setAttribute('aria-hidden', 'true');
  return box;
}
