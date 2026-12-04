// A random one-time password (no look-alike characters such as 0/O or 1/l). Used for every account the admin creates:
// a shared default password such as "rider123" must never exist.
const CHARS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function randomPassword(length = 10): string {
  const rnd = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(rnd, n => CHARS[n % CHARS.length]).join('');
}
