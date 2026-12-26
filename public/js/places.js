/**
 * Every kind of sender: where they belong and how they talk.
 * r/b = right/back on screen. Order is reading order: people and duties first, offers last.
 */
export const PLACES = {
  friend: { place: 'Your villa', who: 'Friend', r: 17.5, b: 20.5, hello: 'My dear friend, I brought you something.', about: 'Letters from real people.' },
  courier: { place: 'Guild Hall', who: 'Work page', r: -17.5, b: 20.5, hello: 'A dispatch from the guild, for your eyes.', about: 'Mail from your work addresses.' },
  owl: { place: 'University', who: 'Scholar', r: -5.8, b: 24.5, hello: 'Ahem. A notice for my student.', about: 'University and course mail.' },
  banker: { place: 'Bank', who: 'Banker', r: 6, b: 24.5, hello: 'Good day. A word about your account.', about: 'Statements, reminders and account notices.' },
  guard: { place: 'City Gate', who: 'Swiss Guard', r: 0, b: -24.5, hello: 'Halt! A secret key. It melts fast.', about: 'Security and sign-in codes. They stay hidden until you ask.' },
  driver: { place: 'Coach House', who: 'Coachman', r: -25, b: -5.5, hello: 'Whoa there! Your travel slip.', about: 'Rides and food deliveries.' },
  shopkeeper: { place: 'Market Loggia', who: 'Merchant', r: 25, b: 8.5, hello: 'Your goods, wrapped and ready.', about: 'Orders, receipts and subscriptions.' },
  newspaper: { place: 'Print House', who: 'Town crier', r: -24, b: 8.5, hello: 'Hear ye! Fresh from the press.', about: 'Newsletters and articles you chose to read.' },
  gossip: { place: 'Theatre', who: 'Venetian lady', r: 25, b: -5.5, hello: 'You will not believe whom I just saw…', about: 'Facebook, LinkedIn, Reddit and friends.' },
  hawker: { place: 'Fairground', who: 'Jester', r: 20, b: -19, hello: 'Special price! Only today! And tomorrow!', about: 'Promotions and offers.' },
  stranger: { place: 'Dark alley', who: 'Plague doctor', r: -20.5, b: -20, hello: 'Psst. You did not see me.', about: 'Spam. A detective who rescues good mail from here comes in a later version.' },
};
export const ORDER = Object.keys(PLACES);

/** Where the i-th of n visitors stands, always outside their own building. */
export function queueSpot(role, i, n, gap = 2.9) {
  if (role === 'urgent') return [(i - (n - 1) / 2) * 3.4, -5.4];
  const { r, b } = PLACES[role];
  if (role === 'guard') return [-5.8 - i * gap, b + 1.6];
  if (b > 15) return [r - (Math.abs(r) > 10 ? Math.sign(r) * 1.8 : 0) + (i - (n - 1) / 2) * gap, b - 7];
  return [r - Math.sign(r) * ((role === 'driver' ? 8.4 : 6.2) + i * gap), b - 2.4];
}
