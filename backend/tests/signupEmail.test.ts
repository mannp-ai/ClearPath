import { acceptableEmail } from '../src/utils/signupEmail';

const fail = (code: string) => async () => { throw Object.assign(new Error(code), { code }); };
const dns = (mx: () => Promise<unknown>, a: () => Promise<unknown> = fail('ENOTFOUND')) => ({ resolveMx: mx, resolve4: a }) as never;

describe('sign-up email check', () => {
  it('refuses throwaway inboxes and domains that cannot receive mail', async () => {
    expect(await acceptableEmail('a@Mailinator.com', dns(async () => [{ exchange: 'mx', priority: 1 }]))).toBe(false);
    expect(await acceptableEmail('a@nothing.example', dns(fail('ENOTFOUND')))).toBe(false);
    expect(await acceptableEmail('a@refuses.example', dns(async () => [{ exchange: '', priority: 0 }]))).toBe(false);
  });

  it('accepts real mail domains and does not block people when DNS is down', async () => {
    expect(await acceptableEmail('a@college.ac.in', dns(async () => [{ exchange: 'mx', priority: 1 }]))).toBe(true);
    expect(await acceptableEmail('a@nomx.example', dns(fail('ENODATA'), async () => ['1.2.3.4']))).toBe(true);
    expect(await acceptableEmail('a@college.ac.in', dns(fail('ETIMEOUT')))).toBe(true);
  });
});
