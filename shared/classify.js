// Decides which character brings a letter. Pure rules: nothing leaves the computer.

const NEWS = ['substack.com', 'medium.com', 'beehiiv.com', 'hodinkee.com', 'the-scientist.com', 'physorg.com', 'techcrunch.com', 'wired.com', 'theverge.com', 'morningbrew.com', 'tldrnewsletter.com', 'predictabledesigns.com', 'hackster.io', 'ieee.org'];
const SOCIAL = ['facebookmail.com', 'facebook.com', 'linkedin.com', 'redditmail.com', 'instagram.com', 'x.com', 'twitter.com', 'discord.com', 'quora.com', 'tiktok.com', 'youtube.com'];
const RIDES = ['uber.com', 'pickme.lk', 'bolt.eu', 'lyft.com', 'grab.com'];
const SHOPS = ['alibaba.com', 'aliexpress.com', 'amazon.com', 'ebay.com', 'daraz.lk', 'paypal.com', 'payhere.lk', 'link.com', 'stripe.com'];

const CODE = /\b(verification|security|authentication|login|log-in|sign-in|access|confirmation) code\b|\bone[- ]time (code|password|passcode|pin)\b|\b(otp|2fa code|passcode)\b/i;
const RECEIPT = /\b(receipt|invoice|order|payment|purchase|refund|shipped|shipment|delivered|delivery|subscription|renew(s|al)?|on its way)\b/i;
const TRIP = /\b(trip|ride|order|receipt|delivery)\b/i;
const URGENT = /\b(overdue|past due|declined|payment failed|final notice|action required|will be cancell?ed|account (is |was |has been )?lock(ed)?|suspicious|security alert|unauthori[sz]ed)\b/i;
const NOREPLY = /^(no-?reply|do-?not-?reply|not-for-reply|notifications?|mailer|newsletters?)\b/i;

export const domainOf = email => (email.split('@').pop() || '').toLowerCase().replace(/[>\s]/g, '');
const within = (domain, list) => list.some(d => domain === d.toLowerCase() || domain.endsWith('.' + d.toLowerCase()));

export function classify(mail, config = {}) {
  const role = roleOf(mail, config);
  const canBeUrgent = ['courier', 'owl', 'banker', 'driver', 'shopkeeper', 'friend'].includes(role);
  // Banks tend to hide the point in the body; other senders must say it in the subject.
  const said = role === 'banker' ? `${mail.subject} ${mail.snippet}` : mail.subject;
  return { role, urgent: canBeUrgent && URGENT.test(said), secret: role === 'guard' };
}

function roleOf({ from, subject, labels = [], unsubscribe }, { workDomains = [], newsDomains = [] }) {
  const domain = domainOf(from.email);
  const has = l => labels.includes(l);
  if (has('SPAM')) return 'stranger';
  if (within(domain, [...NEWS, ...newsDomains])) return 'newspaper';
  if (CODE.test(subject) && !has('CATEGORY_PROMOTIONS')) return 'guard';
  if (within(domain, workDomains)) return 'courier';
  if (/(^|\.)(edu|ac)(\.[a-z]{2})?$/.test(domain)) return 'owl';
  if (within(domain, SOCIAL)) return 'gossip';
  if (has('CATEGORY_PROMOTIONS')) return 'hawker';
  if (/bank/.test(domain)) return 'banker';
  if (within(domain, RIDES)) return TRIP.test(subject) ? 'driver' : 'hawker';
  if (within(domain, SHOPS) || RECEIPT.test(subject) && (NOREPLY.test(from.email) || !has('CATEGORY_PERSONAL') || /-no-?reply@/i.test(from.email))) return 'shopkeeper';
  if (has('CATEGORY_SOCIAL')) return 'gossip';
  if (unsubscribe || has('CATEGORY_UPDATES') || has('CATEGORY_FORUMS') || NOREPLY.test(from.email)) return 'newspaper';
  return 'friend';
}

const DOTS = '••••••';
export function maskCodes(text) {
  return text
    .replace(/\b(?=[A-Z0-9-]*\d)[A-Z0-9]{4}-[A-Z0-9]{4}\b/g, DOTS)
    .replace(/\b\d{3,4}[ -]\d{3,4}\b/g, DOTS)
    .replace(/\b\d{4,8}\b/g, DOTS)
    .replace(/\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{6,8}\b/g, DOTS);
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export function cleanText(text = '') {
  return text
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, e) => {
      if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? all;
      const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    })
    // Invisible padding newsletters add after their preview line. The joiner stays when it
    // is doing real work inside Sinhala, Arabic or emoji.
    .replace(/[\u034f\u00ad\u200b\u200e\u200f\u2060\ufeff]/g, '')
    .replace(/(^|\s)[\u200c\u200d]+(?=\s|$)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
