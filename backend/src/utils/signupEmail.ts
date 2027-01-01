import { promises as dns } from 'dns';

// shortcut: the common throwaway inboxes only; use a maintained list if these get abused.
const THROWAWAY = new Set([
  'mailinator.com', 'guerrillamail.com', '10minutemail.com', 'tempmail.com', 'temp-mail.org', 'yopmail.com',
  'trashmail.com', 'getnada.com', 'sharklasers.com', 'dispostable.com', 'maildrop.cc', 'throwawaymail.com',
]);
// DNS answers that mean "nothing there". Anything else is our problem, not the visitor's.
const ABSENT = ['ENOTFOUND', 'ENODATA'];

/** False for throwaway inboxes and for domains that cannot receive mail. A DNS outage lets the address through. */
export async function acceptableEmail(email: string, resolver: Pick<typeof dns, 'resolveMx' | 'resolve4'> = dns): Promise<boolean> {
  const domain = email.slice(email.lastIndexOf('@') + 1).toLowerCase();
  if (THROWAWAY.has(domain)) return false;
  const code = (e: unknown) => (e as NodeJS.ErrnoException).code ?? '';
  try {
    const mx = await resolver.resolveMx(domain);
    return mx.some((r) => r.exchange && r.exchange !== '.');
  } catch (e) {
    if (!ABSENT.includes(code(e))) return true;
  }
  // A domain without MX records can still take mail on its own address.
  try {
    return (await resolver.resolve4(domain)).length > 0;
  } catch (e) {
    return !ABSENT.includes(code(e));
  }
}
