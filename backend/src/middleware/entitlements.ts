import type { NextFunction, Request, Response } from 'express';

// Pro is decided here, on the server, from the stored plan and its expiry. The browser only reflects it.
// Decision 2026-12-17: students are never charged; schools and employers are meant to fund ClearPath.
// shortcut: everything is open to every signed-in person; set to false when a real sponsor offer needs gating.
export const access = { everyone: true };

export function isPro(user: { plan?: string; proUntil?: Date | null } | null | undefined, now: Date = new Date()): boolean {
  if (!user) return false;
  if (access.everyone) return true;
  if (user.plan !== 'pro') return false;
  return !user.proUntil || user.proUntil.getTime() > now.getTime();
}

export const PRO_REQUIRED = { error: 'This feature is part of ClearPath Pro.', code: 'PRO_REQUIRED' } as const;

// Use after authMiddleware. 402 tells the client to show the upgrade page instead of an error.
export function requirePro(req: Request, res: Response, next: NextFunction) {
  if (!req.user?.pro) return res.status(402).json(PRO_REQUIRED);
  return next();
}
