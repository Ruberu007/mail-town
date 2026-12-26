/** Every kind of sender: where they belong and how they talk. r/b = right/back on screen. */
export const PLACES = {
  newspaper: { place: 'Newsstand', who: 'Newspaper kid', r: -9.2, b: 1.6, hello: 'Extra, extra! Fresh off the press.', about: 'Newsletters and articles you chose to read.' },
  courier: { place: 'Office', who: 'Office courier', r: -10.4, b: 8.6, hello: 'Delivery from work. Signature optional.', about: 'Mail from your work addresses.' },
  owl: { place: 'Campus', who: 'Professor', r: -3.8, b: 12.4, hello: 'Ahem. A notice for my student.', about: 'University and course mail.' },
  banker: { place: 'Bank', who: 'Banker', r: 4.6, b: 12.2, hello: 'Good day. A word about your account.', about: 'Statements, reminders and account notices.' },
  shopkeeper: { place: 'Market', who: 'Shopkeeper', r: 9.8, b: 1.4, hello: 'Your parcel news, wrapped and ready.', about: 'Orders, receipts and subscriptions.' },
  friend: { place: 'Your house', who: 'Friend', r: 11, b: 8.2, hello: 'Hey! I brought you something.', about: 'Letters from real people.' },
  driver: { place: 'Garage', who: 'Tuk-tuk driver', r: -14.8, b: -2.2, hello: 'Beep beep! Here is your trip slip.', about: 'Rides and food deliveries.' },
  gossip: { place: 'Café', who: 'Town gossip', r: 15, b: -2.4, hello: 'You will not believe who I just saw…', about: 'Facebook, LinkedIn, Reddit and friends.' },
  guard: { place: 'Gate', who: 'Gate guard', r: -3.6, b: -10.6, hello: 'Halt! A secret key. It melts fast.', about: 'Security and sign-in codes. They stay hidden until you ask.' },
  hawker: { place: 'Hawker stalls', who: 'Hawker', r: 9.6, b: -8, hello: 'Special price! Only today! And tomorrow!', about: 'Promotions and offers.' },
  stranger: { place: 'Dark alley', who: 'Masked stranger', r: -9.8, b: -8.2, hello: 'Psst. You did not see me.', about: 'Spam. A detective who rescues good mail from here comes in a later version.' },
};
