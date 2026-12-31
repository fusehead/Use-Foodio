/** Older records carry these made-up lines (added automatically at creation); checkout never applied them. */
const FAKE = ['10% OFF on first order', 'Free delivery on orders over ৳500'];
export const realOffers = (offers?: string[]): string[] => (offers || []).filter(o => !FAKE.includes(o));
