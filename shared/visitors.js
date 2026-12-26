import { domainOf } from './classify.js';
import { professionRole } from './professions.js';

const SECOND_LEVEL = new Set(['ac', 'co', 'com', 'edu', 'gov', 'net', 'org']);
function ownerDomain(email) {
  const parts = domainOf(email).split('.');
  const deep = parts.length > 2 && parts.at(-1).length === 2 && SECOND_LEVEL.has(parts.at(-2));
  return parts.slice(deep ? -3 : -2).join('.');
}

const PLATFORMS = { 'facebookmail.com': 'Facebook', 'facebook.com': 'Facebook', 'linkedin.com': 'LinkedIn', 'redditmail.com': 'Reddit', 'instagram.com': 'Instagram', 'youtube.com': 'YouTube', 'x.com': 'X', 'quora.com': 'Quora', 'discord.com': 'Discord' };

const PUBLIC_MAIL = new Set(['gmail.com', 'googlemail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'live.com', 'icloud.com', 'me.com', 'proton.me', 'protonmail.com', 'aol.com', 'gmx.com', 'substack.com', 'medium.com', 'stripe.com', 'google.com']);
/** The two names a sender can be moved under: just them, or everyone at their company. */
export function moveKeys(key) {
  const own = key.slice(key.indexOf('|') + 1), first = own.split('|')[0];
  const domain = first.includes('@') ? ownerDomain(first) : first;
  return { own, domain, company: PUBLIC_MAIL.has(domain) ? null : '@' + domain };
}
/** Where this sender goes: the reader's own choice first, then their profession, then the usual rules. */
export function movedRole(key, moved = {}, profession = '') {
  const { own, company, domain } = moveKeys(key);
  return moved[own] ?? (company && moved[company]) ?? professionRole(profession, key.slice(0, key.indexOf('|')), domain);
}

function senderKey(mail, name) {
  // Two friends can share a name, so a person is known by the whole address.
  return `${mail.role}|${mail.role === 'friend' ? mail.from.email.toLowerCase() : ownerDomain(mail.from.email)}|${name.toLowerCase()}`;
}
/** Who a crowd belongs to. Social sites put your friends' names on their mail; use the site's. */
export function crowdIdentity(mail) {
  const name = (mail.role === 'gossip' && PLATFORMS[ownerDomain(mail.from.email)]) || mail.from.name || mail.from.email || 'Unknown sender';
  return { key: senderKey(mail, name), name };
}

/** One character per sender, carrying all of that sender's letters. */
export function groupVisitors(mails, keptIds = new Set()) {
  const byKey = new Map();
  for (const mail of mails) {
    if (keptIds.has(mail.id)) continue;
    const name = mail.from.name || mail.from.email;
    const key = senderKey(mail, name);
    if (!byKey.has(key)) byKey.set(key, { key, name, role: mail.role, urgent: false, latest: 0, mails: [], ...(mail.guise && mail.role === 'stranger' && { guise: mail.guise.role }) });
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
