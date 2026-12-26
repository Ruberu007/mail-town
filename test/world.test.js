import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classify } from '../shared/classify.js';

const LABEL = { P: 'CATEGORY_PROMOTIONS', U: 'CATEGORY_UPDATES', C: 'CATEGORY_SOCIAL', H: 'CATEGORY_PERSONAL', F: 'CATEGORY_FORUMS' };
export function score(file) {
  const rows = readFileSync(new URL(`mail/${file}.txt`, import.meta.url), 'utf8').trim().split('\n').filter(l => !l.startsWith('#')).map(l => l.split('|'));
  const wrong = rows.map(([who, email, subject, l, want]) => ({ who, subject, want, got: classify({ from: { name: '', email }, subject, snippet: '', labels: [LABEL[l]], unsubscribe: null }).role })).filter(r => r.got !== r.want);
  return { total: rows.length, right: rows.length - wrong.length, wrong };
}
for (const [file, floor] of [['typical', .95], ['unseen', .8]]) test(`${file} mail of many professions reaches the right building`, t => {
  const s = score(file);
  t.diagnostic(`${file}: ${s.right} of ${s.total}`);
  s.wrong.forEach(w => t.diagnostic(`${w.who}: ${w.subject} -> ${w.got}, not ${w.want}`));
  assert.ok(s.right / s.total >= floor, `${s.right} of ${s.total}`);
});
test('official and unknown letters can be urgent; a sign-in alert has no code to hide', () => {
  const c = (email, subject) => classify({ from: { name: '', email }, subject, snippet: '', labels: [LABEL.U], unsubscribe: null });
  assert.deepEqual(c('noreply@tax.gov.uk', 'Final notice: tax overdue'), { role: 'chancery', urgent: true, secret: false });
  assert.deepEqual(c('noreply@odd.example', 'Final notice'), { role: 'post', urgent: true, secret: false });
  assert.deepEqual(c('no-reply@accounts.google.com', 'Security alert: new sign-in on Windows'), { role: 'guard', urgent: true, secret: false });
});
