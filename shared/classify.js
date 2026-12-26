// Decides which character brings a letter. Pure rules: nothing leaves the computer.

const NEWS = ['substack.com', 'medium.com', 'beehiiv.com', 'hodinkee.com', 'the-scientist.com', 'physorg.com', 'techcrunch.com', 'wired.com', 'theverge.com', 'morningbrew.com', 'tldrnewsletter.com', 'predictabledesigns.com', 'ieee.org'];
const SOCIAL = ['facebookmail.com', 'facebook.com', 'linkedin.com', 'redditmail.com', 'instagram.com', 'x.com', 'twitter.com', 'discord.com', 'quora.com', 'tiktok.com', 'youtube.com'];
const RIDES = ['uber.com', 'pickme.lk', 'bolt.eu', 'lyft.com', 'grab.com'];
const SHOPS = ['alibaba.com', 'aliexpress.com', 'amazon.com', 'ebay.com', 'daraz.lk', 'paypal.com', 'payhere.lk', 'link.com', 'stripe.com'];

const LEARNING = ['coursera.org', 'duolingo.com', 'udemy.com', 'udemymail.com', 'edx.org', 'khanacademy.org', 'skillshare.com', 'brilliant.org', 'lumosity.com', 'hellotalk.com', 'codecademy.com', 'datacamp.com', 'futurelearn.com', 'busuu.com', 'babbel.com'];
const TECH = ['github.com', 'gitlab.com', 'atlassian.com', 'atlassian.net', 'hackster.io', 'arduino.cc', 'lmstudio.ai', 'nousresearch.com', 'openai.com', 'anthropic.com', 'huggingface.co', 'vercel.com', 'netlify.com', 'cloudflare.com', 'docker.com', 'npmjs.com', 'digitalocean.com', 'notion.so', 'figma.com', 'slack.com', 'zoom.us', 'jetbrains.com', 'stackoverflow.email'];
const TRAVEL = ['booking.com', 'airbnb.com', 'agoda.com', 'expedia.com', 'trip.com', 'tripadvisor.com', 'skyscanner.net', 'hotels.com', 'srilankan.com', 'emirates.com', 'emirates.email', 'qatarairways.com', 'airasia.com', 'singaporeair.com'];
const BILLS = ['dialog.lk', 'slt.lk', 'slt.com.lk', 'mobitel.lk', 'hutch.lk', 'airtel.lk', 'ceb.lk', 'leco.lk', 'waterboard.lk'];

const BILL = /\b(e-?bill|(electricity|water|phone|internet|gas|utility|monthly|mobile|broadband) (e-?)?bill|your bill)\b/i;
const TRIP_AWAY = /\b(flight|boarding pass|itinerary|e-?ticket|hotel (booking|reservation)|your (stay|reservation|booking))\b/i;
const HEALTH = /\b(prescription|lab (report|results?)|medical (report|appointment)|(doctor|clinic|hospital|dental) appointment|your appointment)\b/i;
const CARE = /(hospital|clinic|dental|pharma(?!ceuticals)|health(?!news))/;
const SALE = /\d+ ?% off|\bsave (up to )?\W?\d|\b(sale|discount|deals?|offer ends|last chance)\b/i;

const CODE = /\b(verification|security|authentication|login|log-in|sign-in|access|confirmation) code\b|\bone[- ]time (code|password|passcode|pin)\b|\b(otp|2fa code|passcode)\b/i;
const RECEIPT = /\b(receipt|invoice|order|payment|purchase|refund|shipped|shipment|delivered|delivery|subscription|renew(s|al)?|on its way)\b/i;
const TRIP = /\b(trip|ride|order|receipt|delivery)\b/i;
const URGENT = /\b(overdue|past due|declined|payment failed|final notice|action required|will be cancell?ed|account (is |was |has been )?lock(ed)?|suspicious|security alert|unauthori[sz]ed)\b/i;
const NOREPLY = /^(no-?reply|do-?not-?reply|not-for-reply|notifications?|mailer|newsletters?)\b/i;
// Shared mailboxes: a business is writing, not a person.
const DESK = /^(info|orders?|sales|support|billing|accounts?|service|help|hello|team|store|shop)@/i;

export const domainOf = email => (email.split('@').pop() || '').toLowerCase().replace(/[>\s]/g, '');
const within = (domain, list) => list.some(d => domain === d.toLowerCase() || domain.endsWith('.' + d.toLowerCase()));

export function classify(mail, config = {}) {
  const role = roleOf(mail, config);
  const canBeUrgent = ['courier', 'owl', 'banker', 'driver', 'shopkeeper', 'friend', 'bills', 'travel', 'health', 'tech'].includes(role);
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
  // Words like "flight" only count in automatic mail. People write about flights too.
  const automatic = NOREPLY.test(from.email) || /no-?reply/i.test(from.email) || Boolean(unsubscribe) || has('CATEGORY_UPDATES');
  const advert = has('CATEGORY_PROMOTIONS');
  if (!(advert && SALE.test(subject))) {
    if (within(domain, LEARNING)) return 'learning';
    if (within(domain, TECH) && !RECEIPT.test(subject)) return 'tech';
    if (within(domain, TRAVEL)) return 'travel';
  }
  if (advert) return 'hawker';
  if (within(domain, BILLS) || automatic && BILL.test(subject) && !/bank/.test(domain)) return 'bills';
  if (/bank/.test(domain)) return 'banker';
  if (within(domain, RIDES)) return TRIP.test(subject) ? 'driver' : 'hawker';
  if (automatic && TRIP_AWAY.test(subject)) return 'travel';
  if (automatic && HEALTH.test(subject) || CARE.test(domain)) return 'health';
  if (within(domain, SHOPS) || RECEIPT.test(subject) && (NOREPLY.test(from.email) || DESK.test(from.email) || !has('CATEGORY_PERSONAL') || /-no-?reply@/i.test(from.email))) return 'shopkeeper';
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
