/** Every kind of sender: where they belong and how they talk. Order is reading order: duties first, offers last. */
export const PLACES = {
  friend: { place: 'Your villa', who: 'Friend', hello: 'My dear friend, I brought you something.', about: 'Letters from real people.' },
  courier: { place: 'Guild Hall', who: 'Work page', hello: 'A dispatch from the guild, for your eyes.', about: 'Work mail, shared documents, payslips and rosters.' },
  trade: { place: 'Trading Post', who: 'Trader', hello: 'A customer asks for you.', about: 'New orders, customer enquiries and support tickets.' },
  chancery: { place: 'Chancery', who: 'Magistrate', hello: 'An official matter. Kindly read it.', about: 'Government, tax, courts, permits and pensions.' },
  owl: { place: 'University', who: 'Scholar', hello: 'Ahem. A notice for my student.', about: 'University and course mail.' },
  learning: { place: 'Academy', who: 'Philosopher', hello: 'A little practice, every single day.', about: 'Courses, languages and lessons.' },
  banker: { place: 'Bank', who: 'Banker', hello: 'Good day. A word about your account.', about: 'Statements, reminders and account notices.' },
  bills: { place: 'Toll House', who: 'Toll clerk', hello: 'The account is drawn up. Kindly settle.', about: 'Phone, internet, power and water bills.' },
  health: { place: 'Apothecary', who: 'Apothecary', hello: 'For your good health.', about: 'Appointments, results and prescriptions.' },
  bells: { place: 'Bell Tower', who: 'Bell ringer', hello: 'Ding dong! Mark the hour.', about: 'Invitations, tickets and appointments.' },
  jobs: { place: 'Hiring Hall', who: 'Herald', hello: 'A post is open. Shall I put your name down?', about: 'Job alerts, applications and interviews.' },
  travel: { place: 'Harbour', who: 'Navigator', hello: 'Fair winds! Your passage is noted.', about: 'Flights, hotels and bookings.' },
  guard: { place: 'City Gate', who: 'Swiss Guard', hello: 'Halt! A secret key. It melts fast.', about: 'Security and sign-in codes. They stay hidden until you ask.' },
  driver: { place: 'Coach House', who: 'Coachman', hello: 'Whoa there! Your travel slip.', about: 'Rides and food deliveries.' },
  shopkeeper: { place: 'Market Loggia', who: 'Merchant', hello: 'Your goods, wrapped and ready.', about: 'Orders, receipts, parcels, subscriptions and home listings.' },
  tech: { place: 'Workshop', who: 'Inventor', hello: 'Eureka! Something new on the bench.', about: 'Software, developer tools and gadgets.' },
  post: { place: 'Post Office', who: 'Postmaster', hello: 'I could not tell what kind this is. Have a look?', about: 'Automatic mail that fits nowhere else yet. Use “Wrong building?” to teach the town.' },
  community: { place: 'Community Hall', who: 'Friar', hello: 'Every little helps, good neighbour.', about: 'Charities, faith groups, clubs and volunteering.' },
  newspaper: { place: 'Print House', who: 'Town crier', hello: 'Hear ye! Fresh from the press.', about: 'Newsletters and articles you chose to read.' },
  music: { place: 'Music Hall', who: 'Lute player', hello: 'Something new to enjoy tonight.', about: 'Films, games, music and books.' },
  gossip: { place: 'Theatre', who: 'Venetian lady', hello: 'You will not believe whom I just saw…', about: 'Facebook, LinkedIn, Reddit and friends.' },
  hawker: { place: 'Fairground', who: 'Jester', hello: 'Special price! Only today! And tomorrow!', about: 'Promotions and offers.' },
  stranger: { place: 'Dark alley', who: 'Plague doctor', hello: 'Psst. You did not see me.', about: 'Spam. A detective who rescues good mail from here comes in a later version.' },
};
export const ORDER = Object.keys(PLACES);


// Plots as [right, back, front]. Front plots queue below the building, the others towards the piazza.
const SMALL = { wall: 31.6, gate: -24.5, plots: [[-5.8, 24.5, 1], [6, 24.5, 1], [-17.5, 20.5, 1], [17.5, 20.5, 1], [-24, 8.5], [25, 8.5], [-25, -5.5], [25, -5.5], [-20.5, -20], [20, -19]] };
const LARGE = { wall: 40, gate: -32.5, plots: [[0, 35, 1], [-12.4, 33.5, 1], [12.4, 33.5, 1], [-24.4, 27.5, 1], [24.4, 27.5, 1], [-32, 15], [32, 15], [-34.5, 1.5], [34.5, 1.5], [-33, -12], [33, -12], [-26.5, -25.5], [26, -25.5], [-12.6, 15.5, 1], [12.6, 15.5, 1]] };
const GRAND = { wall: 50, gate: -42, plots: [[0, 44.5, 1], [-12.6, 43, 1], [12.6, 43, 1], [-25.2, 37.5, 1], [25.2, 37.5, 1], [-36.5, 28, 1], [36.5, 28, 1], [-43, 13], [43, 13], [-44.5, -.5], [44.5, -.5], [-43, -14], [43, -14], [-37, -27.5], [37, -27.5], [0, 23.5, 1], [-12.6, 22, 1], [12.6, 22, 1], [-24, 17.5, 1], [24, 17.5, 1], [-15.5, -15, 1], [15.5, -15, 1]] };
// The sides that suit a building, when the plot is free.
const LIKES = { courier: [2, 3], owl: [0, 1], banker: [1, 0], friend: [3, 4], newspaper: [4, 5], shopkeeper: [5, 6], driver: [6, 9], gossip: [7, 8], stranger: [8, 11], hawker: [9, 12], learning: [2, 1], bills: [5, 10], tech: [7, 9], travel: [6, 5], health: [4, 10] };

export const town = { ...SMALL, built: [], free: [] };
/** Gives each building a plot. Buildings that already stand keep theirs while the town stays the same size. */
export function arrange(roles) {
  const wanted = ORDER.filter(r => r !== 'guard' && roles.includes(r)), size = [SMALL, LARGE, GRAND].find(t => t.plots.length >= wanted.length), same = town.plots === size.plots;
  const plot = new Map(), taken = new Set(), give = (r, i) => { plot.set(r, i); taken.add(i); };
  if (same) for (const r of wanted) if (PLACES[r].plot != null) give(r, PLACES[r].plot);
  for (const r of wanted) { const i = LIKES[r]?.[size === SMALL ? 0 : 1]; if (size !== GRAND && i != null && !plot.has(r) && !taken.has(i)) give(r, i); }
  for (const r of wanted) if (!plot.has(r)) give(r, size.plots.findIndex((_, i) => !taken.has(i)));
  for (const r of ORDER) PLACES[r].plot = plot.get(r) ?? null;
  for (const [r, i] of plot) { const [right, back, front] = size.plots[i]; Object.assign(PLACES[r], { r: right, b: back, front: Boolean(front) }); }
  Object.assign(PLACES.guard, { r: 0, b: size.gate, front: false });
  Object.assign(town, size, { built: [...wanted, ...(roles.includes('guard') ? ['guard'] : [])], free: size.plots.filter((_, i) => !taken.has(i)) });
  return town;
}
arrange([]);

/** Where the i-th of n visitors stands, always outside their own building. */
export function queueSpot(role, i, n, gap = 2.9) {
  if (role === 'urgent') return [(i - (n - 1) / 2) * 3.4, -5.4];
  const { r, b, front } = PLACES[role];
  if (role === 'guard') return [-5.8 - i * gap, b + 1.6];
  if (front) return [r - (Math.abs(r) > 15 ? Math.sign(r) * 1.8 : 0) + (i - (n - 1) / 2) * gap, b - 7];
  return [r - Math.sign(r) * ((role === 'driver' ? 8.4 : 6.2) + i * gap), b - 2.4];
}
