// The same email can mean something else in another job. Only those senders are listed here.
const HOSTING = ['booking.com', 'airbnb.com', 'agoda.com', 'expedia.com', 'hotels.com', 'trip.com', 'tripadvisor.com'];
const DRIVING = ['uber.com', 'pickme.lk', 'bolt.eu', 'lyft.com', 'grab.com', 'ubereats.com', 'doordash.com', 'deliveroo.com', 'foodpanda.com', 'foodpanda.lk'];
const PUBLISHING = ['youtube.com', 'instagram.com', 'facebookmail.com', 'tiktok.com', 'twitch.tv', 'behance.net', 'dribbble.com', 'soundcloud.com', 'spotify.com'];

export const PROFESSIONS = {
  '': { label: 'Something else, or rather not say', note: 'Everything is sorted the usual way.' },
  host: { label: 'I run a hotel or rent out rooms', note: 'Booking.com, Airbnb and similar go to the Trading Post, as your customers.', domains: HOSTING, to: 'trade' },
  driver: { label: 'I drive or deliver', note: 'Uber, PickMe and delivery apps go to the Guild Hall, as your work.', domains: DRIVING, to: 'courier' },
  health: { label: 'I work in health care', note: 'Hospital and clinic mail goes to the Guild Hall, as your work.', role: 'health', to: 'courier' },
  creator: { label: 'I am a creator or musician', note: 'YouTube, Instagram, Spotify and similar go to the Trading Post, as your audience.', domains: PUBLISHING, to: 'trade' },
  seller: { label: 'I buy and sell for a living', note: 'Orders and marketplaces go to the Trading Post, as your business.', role: 'shopkeeper', to: 'trade' },
  official: { label: 'I work in government or law', note: 'Government and court mail goes to the Guild Hall, as your work.', role: 'chancery', to: 'courier' },
};
export function professionRole(profession, role, domain) {
  const p = PROFESSIONS[profession];
  if (!p?.to || role === 'guard' || role === 'stranger') return role;
  return p.role === role || p.domains?.includes(domain) ? p.to : role;
}
