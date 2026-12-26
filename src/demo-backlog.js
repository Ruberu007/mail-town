import { classify } from '../shared/classify.js';

// Invented senders: name, address, label, letters, subjects.
const P = 'CATEGORY_PROMOTIONS', U = 'CATEGORY_UPDATES', S = 'CATEGORY_SOCIAL', H = 'CATEGORY_PERSONAL';
const WHO = [
  ['Pinboard Ideas', 'hello@ideas.pinboard.example', P, 742, ['Your taste is a ten', 'More lamps for you', '18 new pins']], ['Pinboard Ideas', 'hello@picks.pinboard.example', P, 391, ['This is gold', 'Brilliant eye']],
  ['Facebook', 'notification@facebookmail.com', S, 655, ['Nila commented on your photo', 'You have a new friend suggestion']], ['Kavi via LinkedIn', 'invitations@linkedin.com', S, 488, ['You have a new invitation', 'People are looking at your profile']],
  ['SkillHill', 'offers@skillhill.example', P, 420, ['Save 50% on your next career', 'Last chance, again']], ['Medium Daily Digest', 'noreply@medium.com', U, 365, ['The mathematics of snowflakes', 'Ten habits of calm people']],
  ['Uber Receipts', 'noreply@uber.com', U, 312, ['Your Friday morning trip with Uber', 'Your Sunday order with Uber Eats']], ['Reddit', 'noreply@redditmail.com', S, 298, ['Trending in r/electronics', 'What is this chip?']],
  ['Dial & Strap', 'news@dialandstrap.example', P, 276, ['Ten watches under 200', 'The daily tick']], ['App Store', 'billing-noreply@appstore.example', U, 188, ['Your order receipt', 'Your subscription renews soon']],
  ['Brightloom HR', 'hr@brightloom.example', H, 174, ['New leave request to review', 'Office notice']], ['Small Machines Weekly', 'smallmachines@substack.com', U, 156, ['The clock that only runs when nobody looks']],
  ['Harbour Bank', 'noreply@harbourbank.example', H, 143, ['Your monthly statement', 'Card payment received']], ['Chip Notes', 'chipnotes@substack.com', U, 131, ['A quiet week for wafers']], ['BrainGym', 'play@braingym.example', P, 128, ['Your brain misses you']],
  ['CodeNest', 'noreply@codenest.example', H, 97, ['Your verification code: 418 207']], ['Slow Travel Letters', 'slowtravel@substack.com', U, 88, ['The train we still talk about']], ['Circuit Corner', 'orders-noreply@circuitcorner.example', U, 74, ['Your order has shipped']],
  ['Pizza Planet Street', 'deals@pizzastreet.example', P, 71, ['Two for one, one for none']], ['Shoe Barn', 'hi@shoebarn.example', P, 66, ['Your size is back']], ['Green Grocer', 'offers@greengrocer.example', P, 58, ['Mangoes, obviously']], ['Night School of Electronics', 'courses@phys.lakeside.ac.lk', H, 42, ['Lecture notes for week 6']],
  ['Nila', 'nila@friends.example', H, 37, ['Dinner on Saturday?', 'Look at this dog']], ['Uncle Ravi', 'ravi@friends.example', H, 23, ['Photos from the lagoon']], ['Cloud Kettle', 'team@cloudkettle.example', U, 21, ['What is new in version 4']], ['Lagoon Dental', 'desk@lagoondental.example', H, 9, ['Time for a check-up']],
  ['Book Nook', 'hello@booknook.example', P, 44, ['Three novels for a rainy week']], ['City Library', 'noreply@citylibrary.example', U, 17, ['Your books are due']], ['Kite Club', 'kites@kiteclub.example', H, 12, ['Wind on Sunday?']],
];
const DAY = 86400e3;

/** A pretend Gmail with about 5,500 old letters, kept in memory. */
export function demoGmail({ delay = 90, now = Date.now() } = {}) {
  let seed = 7;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const box = new Map();
  WHO.forEach(([name, email, label, count, subjects], w) => {
    for (let i = 0; i < count; i++) { const id = `old${w}x${i}`; box.set(id, { id, name, email, label, inbox: true, subject: subjects[Math.floor(rand() * subjects.length)], date: now - (8 + 900 * rand() ** 1.6) * DAY }); }
  });
  const all = [...box.values()].sort((a, b) => b.date - a.date);
  const pause = () => delay && new Promise(r => setTimeout(r, delay * (.5 + rand())));
  return {
    async findIds({ from, after = 0, before = Infinity }) { await pause(); return all.filter(m => m.inbox && m.date >= after && m.date < before && (!from || m.email === from)).map(m => m.id); },
    async letter(id) {
      await pause();
      const m = box.get(id), mail = { id, from: { name: m.name, email: m.email }, subject: m.subject.replace(/\d{3} \d{3}/, '••••••'), snippet: '', date: m.date, labels: [m.label], unsubscribe: [P, U].includes(m.label) ? 'demo' : null };
      return Object.assign(mail, classify({ ...mail, subject: m.subject }, { workDomains: ['brightloom.example'], newsDomains: ['cloudkettle.example'] }));
    },
    async archive(ids) { await pause(); ids.forEach(i => { box.get(i).inbox = false; }); },
    async restore(ids) { await pause(); ids.forEach(i => { box.get(i).inbox = true; }); },
  };
}
