import type { Request } from 'express';
import rateLimit from 'express-rate-limit';

// Counted per email address; with perIp, per email and visitor, so one visitor's attempts do not lock the owner out.
// shortcut: in memory and per instance, and many addresses together can still reach the email-wide ceiling; add a shared store and CAPTCHA if abused.
export const emailLimiter = (windowMs: number, max: number, counts: { skipSuccessfulRequests?: boolean; skipFailedRequests?: boolean; perIp?: boolean } = {}) => {
  const { perIp, ...skips } = counts;
  const email = (req: Request) => String(req.body?.email ?? '').trim().toLowerCase().slice(0, 254);
  const keyGenerator = (req: Request) => (perIp ? `${email(req)}|${req.ip}` : email(req));
  return rateLimit({ windowMs, max, standardHeaders: false, legacyHeaders: false, keyGenerator, skip: (req) => !email(req), ...skips });
};
