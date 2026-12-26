import { domainOf } from './classify.js';

const SECOND_LEVEL = new Set(['ac', 'co', 'com', 'edu', 'gov', 'net', 'org']);
function ownerDomain(email) {
  const parts = domainOf(email).split('.');
  const deep = parts.length > 2 && parts.at(-1).length === 2 && SECOND_LEVEL.has(parts.at(-2));
  return parts.slice(deep ? -3 : -2).join('.');
}

/** One character per sender, carrying all of that sender's letters. */
export function groupVisitors(mails, keptIds = new Set()) {
  const byKey = new Map();
  for (const mail of mails) {
    if (keptIds.has(mail.id)) continue;
    const name = mail.from.name || mail.from.email;
    const key = `${mail.role}|${ownerDomain(mail.from.email)}|${name.toLowerCase()}`;
    if (!byKey.has(key)) byKey.set(key, { key, name, role: mail.role, urgent: false, latest: 0, mails: [] });
    const v = byKey.get(key);
    v.mails.push(mail);
    v.urgent ||= mail.urgent;
    v.latest = Math.max(v.latest, mail.date);
  }
  const all = [...byKey.values()];
  for (const v of all) v.mails.sort((a, b) => b.urgent - a.urgent || b.date - a.date);
  return all.sort((a, b) => b.urgent - a.urgent || b.latest - a.latest);
}

/** Uber sends a first and a corrected receipt in one thread, so only the latest counts. */
export function sumReceipts(mails) {
  const last = new Map();
  for (const m of mails) if (!(last.get(m.threadId)?.date > m.date)) last.set(m.threadId, m);
  const cents = {};
  let counted = 0, unread = 0;
  for (const m of last.values()) {
    const hit = m.snippet.match(/Total\s+([A-Z]{3}|[$€£₹])\s?([\d,]+(?:\.\d{1,2})?)/);
    if (!hit) { unread++; continue; }
    cents[hit[1]] = (cents[hit[1]] || 0) + Math.round(Number(hit[2].replace(/,/g, '')) * 100);
    counted++;
  }
  return { totals: Object.fromEntries(Object.entries(cents).map(([c, n]) => [c, n / 100])), counted, unread };
}
