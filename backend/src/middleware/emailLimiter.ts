import type { Request } from 'express';
import rateLimit from 'express-rate-limit';

// Counted per email address, because behind the proxies the visitor's IP is not reliable.
// shortcut: in memory and per instance, and someone can lock an address out for one window; add a shared store and CAPTCHA if abused.
export const emailLimiter = (windowMs: number, max: number, counts: { skipSuccessfulRequests?: boolean; skipFailedRequests?: boolean } = {}) => {
  const email = (req: Request) => String(req.body?.email ?? '').trim().toLowerCase().slice(0, 254);
  return rateLimit({ windowMs, max, standardHeaders: false, legacyHeaders: false, keyGenerator: email, skip: (req) => !email(req), ...counts });
};
