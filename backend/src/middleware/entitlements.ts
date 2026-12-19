import type { NextFunction, Request, Response } from 'express';
import { paymentsEnabled } from '../services/razorpay';

// Pro is decided here, on the server, from the stored plan and its expiry. The browser only reflects it.
// Everything is open to every signed-in person until payments are switched on (see services/razorpay).
export const access = { everyone: !paymentsEnabled() };

export function isPro(user: { plan?: string; proUntil?: Date | null } | null | undefined, now: Date = new Date()): boolean {
  if (!user) return false;
  if (access.everyone) return true;
  if (user.plan !== 'pro') return false;
  return !user.proUntil || user.proUntil.getTime() > now.getTime();
}

export const PRO_REQUIRED = { error: 'This is part of ClearPath Pro. See the Pricing page to upgrade.', code: 'PRO_REQUIRED' } as const;

// Use after authMiddleware. 402 tells the client to show the upgrade page instead of an error.
export function requirePro(req: Request, res: Response, next: NextFunction) {
  if (!req.user?.pro) return res.status(402).json(PRO_REQUIRED);
  return next();
}
