import { classify, cleanText } from '../shared/classify.js';
import { hideSecrets, toSuspect } from './gmail.js';

// Everything here is invented. No real mail belongs in this file.
const WORK = { workDomains: ['brightloom.example'] };
const P = ['CATEGORY_PROMOTIONS'], U = ['CATEGORY_UPDATES'], S = ['CATEGORY_SOCIAL'], H = ['CATEGORY_PERSONAL'];
const LETTERS = [
  [22, 'Harbour Bank', 'noreply@harbourbank.example', 'Card payment reminder', 'Your card payment is overdue. Pay the minimum amount of LKR 4,200 by 29 December to avoid a late fee.', H],
  [48, 'App Store', 'billing-noreply@appstore.example', 'Payment declined for Lingo Plus', 'Update your payment method to keep your subscription.', U],
  [3, 'CodeNest', 'noreply@codenest.example', 'Your verification code: 418 207', 'Use 418 207 to finish signing in. It expires in 15 minutes.', H],
  [95, 'Night School of Electronics', 'courses@phys.lakeside.ac.lk', 'Timetable for the first semester', 'Lectures start on 16 January. Lab groups are attached, please check yours.', H],
  [30, 'Brightloom HR', 'hr@brightloom.example', 'New leave request to review', 'Kavi has asked for one day off on 28 December.', H],
  [130, 'Brightloom HR', 'hr@brightloom.example', 'Office closed on 1 January', 'The office reopens on Monday. On-call list inside.', H],
  [55, 'Nila', 'nila@friends.example', 'Dinner on Saturday?', 'We are trying the new kottu place at seven. Bring your camera!', H],
  [410, 'Uncle Ravi', 'ravi@friends.example', 'Photos from the lagoon', 'Found these from last April. You are asleep in most of them.', H],
  [70, 'Uber Receipts', 'noreply@uber.com', 'Your Friday morning trip with Uber', 'Total LKR 760.00 Trip fare LKR 735.00 Booking fee LKR 25.00', H],
  [300, 'Uber Receipts', 'noreply@uber.com', 'Your Thursday evening order with Uber Eats', 'Total LKR 2,350.00 Thanks for ordering.', U],
  [160, 'Circuit Corner', 'orders-noreply@circuitcorner.example', 'Your order has shipped', '1 x laser module, 2 x breadboard. Arriving Tuesday.', U],
  [15, 'Small Machines Weekly', 'smallmachines@substack.com', 'The clock that only runs when nobody looks', 'A tour of the strangest mechanisms we met this year, and how to build one.', U],
  [120, 'Chip Notes', 'chipnotes@substack.com', 'Week 51: a quiet week for wafers', 'Three charts, one rumour and a very old oscilloscope.', U],
  [210, 'Slow Travel Letters', 'slowtravel@substack.com', 'The train we still talk about', 'Kandy to Ella, windows open, no plans.', U],
  [240, 'Medium Daily Digest', 'noreply@medium.com', 'The mathematics of snowflakes', 'Today: symmetry, patience and a freezer.', U],
  [40, 'LinkedIn', 'invitations@linkedin.com', 'You have 2 new invitations', 'See who wants to connect.', S],
  [85, 'Facebook', 'notification@facebookmail.com', 'Nila commented on your photo', 'That hat again?!', S],
  [12, 'Pinboard Ideas', 'hello@ideas.pinboard.example', 'Your taste is a ten', '18 new pins picked for you.', P],
  [200, 'Pinboard Ideas', 'hello@picks.pinboard.example', 'This is gold', 'More things to save and never look at.', P],
  [350, 'Pinboard Ideas', 'hello@ideas.pinboard.example', 'Brilliant eye', 'Lamps. So many lamps.', P],
  [180, 'SkillHill', 'offers@skillhill.example', 'Save 50% on your next career', 'Ends tonight. Probably again tomorrow.', P],
];

// What landed in spam: name, address, subject, preview, what the detective can find out.
const SPAM = [
  [900, 'Asha Fernando', 'asha@friends.example', 'Your camera is still at my place', 'Come by on Sunday, I also baked too much.', { check: 'verified', wrote: true, received: 3 }, H],
  [2600, 'Slow Travel Letters', 'slowtravel@substack.com', 'A very small train', 'This one got lost on the way to you.', { check: 'verified', received: 3 }, U],
  [3100, 'Paper & Ink Studio', 'hello@paperandink.example', 'Your question about notebooks', 'Thanks for visiting our stall. Here is the price list.', { check: 'verified' }, U],
  [260, 'Prize Desk', 'winner@prize-desk.example', 'You have won a free yacht!!!', 'Send your details to claim your prize.', { check: 'unknown', replyTo: 'yacht@another.example' }, P],
  [1500, 'PayPal Support', 'help@secure-pay-login.example', 'Your account will be suspended', 'Verify your account in 24 hours.', { check: 'verified' }, U],
  [4000, 'Harbour Bank', 'alert@harbour-secure.example', 'Unusual sign-in', 'Log in here to keep your money safe.', { check: 'forged' }, U],
];

const raw = () => LETTERS.map(([minutes, name, email, subject, snippet, labels], i) => {
  const mail = {
    id: 'demo' + i, threadId: 'demo' + i, from: { name, email }, subject, snippet: cleanText(snippet),
    date: Date.now() - minutes * 60_000, labels, gmailUrl: null, demo: true,
    unsubscribe: labels === P || email.endsWith('substack.com') ? 'demo' : null,
  };
  return Object.assign(mail, classify(mail, WORK));
});

export const demoSpam = () => ({ more: false, letters: SPAM.map(([minutes, name, email, subject, snippet, facts, labels], i) => toSuspect({ id: 'spam' + i, threadId: 'spam' + i, from: { name, email }, subject, snippet, date: Date.now() - minutes * 60_000, labels: ['SPAM', ...labels], gmailUrl: null, demo: true }, facts, WORK)) });
export const demoMails = () => raw().map(hideSecrets);
export const demoReceipts = () => raw().filter(m => m.role === 'driver');
export const demoReveal = id => { const m = raw().find(x => x.id === id && x.secret); return m && `${m.subject}\n${m.snippet}`; };
