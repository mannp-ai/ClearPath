import { z } from 'zod';
import { Loan } from '../models/Loan';

export const mongoId = /^[a-f\d]{24}$/i;
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD').refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), 'Not a real date');
// Links shown to people must be https: this rules out javascript: and other schemes.
export const httpsUrl = z.string().max(500).url().refine((v) => v.startsWith('https://'), 'Must start with https://');

// Every module that reads a person's loans goes through here, so the ownership filter is applied in one place.
export async function loadOwnedLoans(userId: string, ids?: string[]) {
  const filter: Record<string, unknown> = { userId };
  if (ids) filter._id = { $in: ids };
  return Loan.find(filter).sort({ createdAt: 1 });
}

export const ID_PARAM_ERROR = { error: 'Not found' };
