import { base32, codeAt, matchingStep, newSecret } from '../src/services/totp';
import { activePdf } from '../src/routes/cms';

// RFC 6238 appendix B, SHA-1, truncated to six digits.
const secret = base32(Buffer.from('12345678901234567890'));

describe('two-step sign-in codes', () => {
  it('matches the published test values', () => {
    expect(codeAt(secret, Math.floor(59 / 30))).toBe('287082');
    expect(codeAt(secret, Math.floor(1111111109 / 30))).toBe('081804');
    expect(codeAt(secret, Math.floor(20000000000 / 30))).toBe('353130');
  });

  it('allows one step of clock drift and never the same code twice', () => {
    const now = 1111111109 * 1000;
    const step = Math.floor(now / 30000);
    expect(matchingStep(secret, codeAt(secret, step - 1), 0, now)).toBe(step - 1);
    expect(matchingStep(secret, codeAt(secret, step - 2), 0, now)).toBeNull();
    expect(matchingStep(secret, codeAt(secret, step), step, now)).toBeNull();
    expect(newSecret()).toMatch(/^[A-Z2-7]{32}$/);
  });
});

describe('resume screening', () => {
  it('refuses PDFs with scripts or attached files', () => {
    expect(activePdf(Buffer.from('%PDF-1.7 << /OpenAction << /S /JavaScript >> >>'))).toBe(true);
    expect(activePdf(Buffer.from('%PDF-1.7 << /Type /Page >> Java developer, JS and Launch experience'))).toBe(false);
  });
});
