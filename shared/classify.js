// Decides which character brings a letter. Pure rules: nothing leaves the computer.

const NEWS = ['substack.com', 'medium.com', 'beehiiv.com', 'hodinkee.com', 'the-scientist.com', 'physorg.com', 'techcrunch.com', 'wired.com', 'theverge.com', 'morningbrew.com', 'tldrnewsletter.com', 'predictabledesigns.com', 'ieee.org'];
const SOCIAL = ['facebookmail.com', 'facebook.com', 'linkedin.com', 'redditmail.com', 'instagram.com', 'x.com', 'twitter.com', 'discord.com', 'quora.com', 'tiktok.com', 'youtube.com', 'behance.net', 'dribbble.com', 'pinterest.com', 'threads.net', 'snapchat.com'];
const RIDES = ['uber.com', 'pickme.lk', 'bolt.eu', 'lyft.com', 'grab.com', 'ubereats.com', 'doordash.com', 'deliveroo.com', 'foodpanda.com', 'foodpanda.lk'];
const SHOPS = ['alibaba.com', 'aliexpress.com', 'amazon.com', 'ebay.com', 'daraz.lk', 'paypal.com', 'payhere.lk', 'link.com', 'stripe.com', 'dhl.com', 'fedex.com', 'ups.com', 'usps.com', 'digikey.com', 'mouser.com', 'zillow.com', 'realtor.com', 'rightmove.co.uk', 'ikman.lk'];

const LEARNING = ['coursera.org', 'duolingo.com', 'udemy.com', 'udemymail.com', 'edx.org', 'khanacademy.org', 'skillshare.com', 'brilliant.org', 'lumosity.com', 'hellotalk.com', 'codecademy.com', 'datacamp.com', 'futurelearn.com', 'busuu.com', 'babbel.com'];
const TECH = ['github.com', 'gitlab.com', 'atlassian.com', 'atlassian.net', 'hackster.io', 'arduino.cc', 'lmstudio.ai', 'nousresearch.com', 'openai.com', 'anthropic.com', 'huggingface.co', 'vercel.com', 'netlify.com', 'cloudflare.com', 'docker.com', 'npmjs.com', 'digitalocean.com', 'notion.so', 'figma.com', 'slack.com', 'zoom.us', 'jetbrains.com', 'stackoverflow.email', 'pagerduty.com', 'opsgenie.net', 'sentry.io', 'datadoghq.com', 'teams.microsoft.com', 'trello.com', 'asana.com', 'monday.com', 'clickup.com', 'linear.app', 'circleci.com'];
const TRAVEL = ['booking.com', 'airbnb.com', 'agoda.com', 'expedia.com', 'trip.com', 'tripadvisor.com', 'skyscanner.net', 'hotels.com', 'srilankan.com', 'emirates.com', 'emirates.email', 'qatarairways.com', 'airasia.com', 'singaporeair.com'];
const BILLS = ['dialog.lk', 'slt.lk', 'slt.com.lk', 'mobitel.lk', 'hutch.lk', 'airtel.lk', 'ceb.lk', 'leco.lk', 'waterboard.lk'];

const CAMPUS = ['classroom.google.com', 'instructure.com', 'editorialmanager.com', 'researchgate.net', 'academia-mail.com'];
const MONEY = ['interactivebrokers.com', 'coinbase.com', 'binance.com', 'robinhood.com', 'etrade.com', 'wise.com', 'revolut.com'];
const FITNESS = ['strava.com', 'fitbit.com', 'garmin.com', 'myfitnesspal.com'];
const JOBS = ['indeed.com', 'glassdoor.com', 'upwork.com', 'fiverr.com', 'freelancer.com', 'topjobs.lk', 'ziprecruiter.com', 'monster.com'];
const SELLING = ['shopify.com', 'etsy.com', 'squareup.com', 'hubspot.com', 'salesforce.com', 'zendesk.com', 'freshdesk.com', 'intercom.io', 'gumroad.com', 'patreon.com', 'bandcamp.com', 'pixieset.com'];
const EVENTS = ['eventbrite.com', 'calendly.com', 'meetup.com', 'ticketmaster.com', 'lu.ma'];
const FUN = ['netflix.com', 'spotify.com', 'steampowered.com', 'disneyplus.com', 'primevideo.com', 'hulu.com', 'twitch.tv', 'epicgames.com', 'playstation.com', 'xbox.com', 'nintendo.com', 'soundcloud.com', 'deezer.com', 'crunchyroll.com', 'itch.io', 'goodreads.com', 'audible.com'];
const CAUSES = ['change.org', 'gofundme.com', 'avaaz.org', 'redcross.org', 'unicef.org'];
const PAPERWORK = ['docusign.net', 'adobesign.com', 'hellosign.com', 'dropbox.com', 'sharepointonline.com', 'workday.com', 'myworkday.com', 'bamboohr.com', 'gusto.com'];

const GOVERNMENT = /(^|\.)(gov|mil|gouv|gob|govt)(\.[a-z]+)?$|(^|\.)go\.(jp|kr|th|id|ke|ug|tz)$/;
const SECURITY = /\bsecurity alert\b|\bnew (sign-?in|log-?in|device)\b|\bpassword\b.*\b(reset|changed|updated)\b|\b(reset|change) your password\b|\bunusual (activity|sign-?in)\b/i;
const OFFICIAL = /\b(tax (return|notice)|court|hearing|summons|passport|visa application|pension|permit|licen[cs]e renewal|electoral)\b/i;
const JOB = /\b\d+ (new )?jobs?\b|\bnew job\b|\bjob (alert|invitation|offer|application)\b|\byour (job |grant )?application (was|has|is|to|for)\b|\binterview (invitation|scheduled)\b|\bvacanc(y|ies)\b/i;
const CUSTOMER = /\b(you have a )?new (online )?(order|sale|lead|enquiry|inquiry|customer|booking request)\b|\byou('ve)? (made a sale|sold)\b|\bticket #?\d+|\bnew ticket\b|\bappointment booked by\b|\bpayout\b/i;
const EVENT = /\b(updated )?invitation:|\binvitation to\b|\byour tickets?\b|\b(event|appointment) reminder\b|\brsvp\b|\bnew event\b|\bwebinar\b|\byour appointment\b/i;
const CAUSE = /\b(donation|petition|volunteers?|fundraiser|sermon|(sunday|friday) (service|prayers?))\b/i;
const CAUSE_HOST = /(church|parish|temple|mosque|charity|volunteer)/;
const WORK = /\b(pay ?slip|payroll|(duty |your |shift )roster|rota|shift swap|time ?sheet|time off request|leave request|awaiting (your )?approval|shared with you|shared a (file|folder|document)|please sign|signature requested)\b/i;
const PAPERS = /\b(manuscript|assignment|submissions?|citations?|coursework|exam (results?|timetable))\b/i;
const FINANCE = /\b(policy (renewal|documents?)|trade confirmation|(debited|credited) (from|to)|account statement|credit card)\b/i;
const NEWSY = /\b(newsletter|digest|weekly|briefing|this week|edition|issue #?\d+|press release|top stories)\b/i;
const NEWS_DESK = /^(newsletters?|news|digest|editor|press)@/i;

const BILL = /\b(e-?bill|(electricity|water|phone|internet|gas|utility|monthly|mobile|broadband) (e-?)?bill|your bill)\b/i;
const TRIP_AWAY = /\b(flight|boarding pass|itinerary|e-?ticket|hotel (booking|reservation)|your (stay|reservation|booking))\b/i;
const HEALTH = /\b(prescription|lab (report|results?)|medical (report|appointment)|(doctor|clinic|hospital|dental) appointment|your appointment)\b/i;
const CARE = /(hospital|clinic|dental|pharma(?!ceuticals)|health(?!news))/;
const SALE = /\d+ ?% off|\bsave (up to )?\W?\d|\b(sale|discount|deals?|offer ends|last chance)\b/i;

const CODE = /\b(verification|security|authentication|login|log-in|sign-in|access|confirmation) code\b|\bone[- ]time (code|password|passcode|pin)\b|\b(otp|2fa code|passcode)\b/i;
const RECEIPT = /\b(receipt|quotation|parcel|dispatched|invoice|order|payment|purchase|refund|shipped|shipment|delivered|delivery|subscription|renew(s|al)?|on its way)\b/i;
const TRIP = /\b(earnings|trip|ride|order|receipt|delivery)\b/i;
const URGENT = /\b(overdue|past due|declined|payment failed|final notice|action required|will be cancell?ed|account (is |was |has been )?lock(ed)?|suspicious|security alert|recall notice|legal notice|summons|(is|are) due (today|tomorrow)|unauthori[sz]ed)\b/i;
const NOREPLY = /^(no-?reply|do-?not-?reply|not-for-reply|notifications?|mailer|alerts?|system)\b/i;
// Shared mailboxes: a business is writing, not a person.
const DESK = /^(admin|bookings?|info|orders?|sales|support|billing|accounts?|service|help|hello|team|store|shop)@/i;

export const domainOf = email => (email.split('@').pop() || '').toLowerCase().replace(/[>\s]/g, '');
const within = (domain, list) => list.some(d => domain === d.toLowerCase() || domain.endsWith('.' + d.toLowerCase()));

export function classify(mail, config = {}) {
  const role = roleOf(mail, config);
  const canBeUrgent = ['courier', 'owl', 'banker', 'driver', 'shopkeeper', 'friend', 'bills', 'travel', 'health', 'tech', 'chancery', 'trade', 'post'].includes(role);
  // Banks tend to hide the point in the body; other senders must say it in the subject.
  const said = role === 'banker' ? `${mail.subject} ${mail.snippet}` : mail.subject;
  const code = role === 'guard' && CODE.test(mail.subject), alarm = role === 'guard' && !code;
  return { role, urgent: (canBeUrgent || alarm) && URGENT.test(said), secret: code };
}

function roleOf({ from, subject, labels = [], unsubscribe }, { workDomains = [], newsDomains = [] }) {
  const domain = domainOf(from.email), has = l => labels.includes(l), from_ = list => within(domain, list);
  const advert = has('CATEGORY_PROMOTIONS'), money = RECEIPT.test(subject), bank = /bank|insurance|assurance/.test(domain) || from_(MONEY);
  // Words like "flight" only count in automatic mail. People write about flights too.
  const automatic = NOREPLY.test(from.email) || /no-?reply/i.test(from.email) || DESK.test(from.email) || Boolean(unsubscribe) || has('CATEGORY_UPDATES') || has('CATEGORY_FORUMS');
  const says = words => automatic && words.test(subject);

  if (has('SPAM')) return 'stranger';
  if (from_([...NEWS, ...newsDomains])) return 'newspaper';
  if (!advert && (CODE.test(subject) || !bank && says(SECURITY))) return 'guard';
  if (from_(workDomains)) return 'courier';
  if (!advert && GOVERNMENT.test(domain)) return 'chancery';
  if (/(^|\.)(edu|ac)(\.[a-z]{2})?$/.test(domain) || from_(CAMPUS) || /(school|college|university)/.test(domain) && !advert) return 'owl';
  if (from_(JOBS) || /^job/i.test(from.email) && automatic) return 'jobs';
  if (from_(SOCIAL) && !advert) return 'gossip';
  if (!(advert && SALE.test(subject))) {
    if (from_(LEARNING)) return 'learning';
    if (from_(TECH) && !money) return 'tech';
    if (from_(TRAVEL)) return 'travel';
    if (from_(FUN) && !money) return 'music';
    if (from_(FITNESS)) return 'health';
    if (from_(EVENTS)) return 'bells';
    if (from_(SELLING) && !/\b(your (order|purchase)|receipt)\b/i.test(subject)) return 'trade';
  }
  if (from_(SOCIAL)) return advert ? 'hawker' : 'gossip';
  if (advert) return 'hawker';
  if (from_(PAPERWORK) || says(WORK)) return 'courier';
  if (from_(RIDES)) return TRIP.test(subject) ? 'driver' : 'hawker';
  if (bank || says(FINANCE)) return 'banker';
  if (from_(BILLS) || says(BILL)) return 'bills';
  if (says(CUSTOMER)) return 'trade';
  if (says(JOB)) return 'jobs';
  if (from_(CAUSES) || automatic && CAUSE_HOST.test(domain) || says(CAUSE)) return 'community';
  if (says(TRIP_AWAY)) return 'travel';
  if (says(HEALTH) || CARE.test(domain)) return 'health';
  if (/^calendar/i.test(from.email) || says(EVENT)) return 'bells';
  if (/^scholar/i.test(from.email) || says(PAPERS)) return 'owl';
  if (says(OFFICIAL)) return 'chancery';
  if (from_(SHOPS) || money && automatic) return 'shopkeeper';
  if (has('CATEGORY_SOCIAL')) return 'gossip';
  if (NEWS_DESK.test(from.email) || says(NEWSY)) return 'newspaper';
  // A mailing list written from a person's own address is a newsletter. A machine's is not.
  if (unsubscribe && !NOREPLY.test(from.email) && !/no-?reply/i.test(from.email) && !DESK.test(from.email)) return 'newspaper';
  return automatic ? 'post' : 'friend';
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
