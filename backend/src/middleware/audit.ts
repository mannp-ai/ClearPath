import type { Request } from 'express';
import { AuditLog } from '../models/AuditLog';

export const audit = (req: Request, action: string, target: string, metadata?: object) =>
  AuditLog.create({ actorId: req.user!.id, action, target, metadata, ip: req.ip });
