import { domainOf } from './classify.js';

// Names scammers borrow, and where the real ones write from.
const BRANDS = {
  paypal: ['paypal.com'], amazon: ['amazon.com', 'amazon.co.uk', 'amazon.de', 'amazon.in', 'amazon.co.jp', 'amazonses.com'], apple: ['apple.com', 'icloud.com'], google: ['google.com', 'youtube.com'], microsoft: ['microsoft.com', 'live.com', 'outlook.com'],
  netflix: ['netflix.com'], facebook: ['facebook.com', 'facebookmail.com', 'meta.com'], instagram: ['instagram.com', 'facebookmail.com'], whatsapp: ['whatsapp.com', 'facebookmail.com'], linkedin: ['linkedin.com'], uber: ['uber.com'], dhl: ['dhl.com', 'dhl.de'], fedex: ['fedex.com'],
  binance: ['binance.com'], coinbase: ['coinbase.com'], docusign: ['docusign.net', 'docusign.com'], github: ['github.com'], spotify: ['spotify.com'],
};
const BAIT = /\b(lottery|jackpot|you('ve| have)? won|winner|inheritance|beneficiary|claim your (prize|reward|funds?)|wire transfer|gift cards?|guaranteed (profit|returns?)|double your|miracle|act now|final warning|account will be (closed|suspended|terminated)|verify your (account|wallet|identity)|seed phrase)\b/i;
const at = (domain, list) => list.some(d => domain === d || domain.endsWith('.' + d));
const root = domain => { const p = domain.split('.'); return p.slice(p.length > 2 && p.at(-1).length === 2 && p.at(-2).length <= 3 ? -3 : -2).join('.'); };

/** Reads the check Gmail itself wrote. Lines from other servers can be faked and are ignored. */
export function senderCheck(lines = [], fromDomain = '') {
  const line = lines.find(l => /^\s*mx\.google\.com\s*;/i.test(l));
  if (!line) return 'unknown';
  const dmarc = line.match(/\bdmarc=(\w+)/i)?.[1].toLowerCase();
  if (dmarc === 'pass') return 'verified';
  if (dmarc === 'fail') return 'forged';
  const signed = [...line.matchAll(/\bdkim=pass\b[^;]*?header\.[id]=@?([\w.-]+)/gi)].some(m => root(m[1].toLowerCase()) === root(fromDomain));
  if (signed) return 'verified';
  return /\bspf=(fail|softfail)\b/i.test(line) ? 'forged' : 'unknown';
}

/** facts: { check, replyTo, wrote, received }. Returns a verdict and the reasons in plain words. */
export function investigate({ from, subject, snippet }, { check, replyTo = '', wrote = false, received = 0 }) {
  const domain = domainOf(from.email), name = from.name.toLowerCase(), clues = [];
  const say = (sign, text) => clues.push({ sign, text });
  let alarm = false, odd = 0;

  if (check === 'verified') say('good', `The address is verified: it really comes from ${domain}.`);
  else if (check === 'forged') { alarm = true; say('bad', `The address failed Google’s check, so it may be forged.`); }
  else say('odd', 'The address could not be verified.');

  const brand = Object.keys(BRANDS).find(b => new RegExp(`\\b${b}\\b`).test(name));
  if (brand && !at(domain, BRANDS[brand])) { alarm = true; say('bad', `It calls itself ${from.name}, but writes from ${domain}.`); }
  else if (/\bbank\b/.test(name) && !/bank/.test(domain)) { alarm = true; say('bad', `It says it is a bank, but writes from ${domain}.`); }
  const shown = name.match(/[\w.+-]+@([\w-]+\.[\w.-]+)/);
  if (shown && root(shown[1]) !== root(domain)) { alarm = true; say('bad', `The name shows ${shown[0]}, but that is not the real address.`); }
  if (/(^|\.)xn--/.test(domain) || /[a-z]/i.test(from.name) && /[\u0370-\u052f]/.test(from.name)) { alarm = true; say('bad', 'It uses look-alike letters from another alphabet.'); }

  const reply = domainOf(replyTo);
  if (reply && root(reply) !== root(domain)) { odd++; say('odd', `Answers would go somewhere else: ${reply}.`); }
  const bait = `${subject} ${snippet}`.match(BAIT);
  if (bait) { odd++; say('odd', `It uses words common in scams: “${bait[0]}”.`); }

  if (wrote) say('good', 'You have written to this address before.');
  if (received >= 3) say('good', 'You already receive their mail outside spam.');
  if (!wrote && received < 3) say('odd', 'You have no history with this sender.');

  const known = wrote || received >= 3;
  const verdict = alarm || odd > 1 && !known ? 'scam' : check === 'verified' && known && !odd ? 'genuine' : 'unsure';
  // Being verified only proves a fake owns its own address, which would reassure for no reason.
  return { verdict, clues: alarm ? clues.filter(c => !c.text.startsWith('The address is verified')) : clues };
}
