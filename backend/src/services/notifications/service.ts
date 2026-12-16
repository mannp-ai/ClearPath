import crypto from 'crypto';
import { sendReminderEmail } from '../mailer';
import { access } from '../../middleware/entitlements';
import { BorrowerProfile } from '../../models/Programs';
import { FederalAnalysis, GraduationPlan } from '../../models/Planning';
import { INotification, IReminder, Notification, Reminder, RuleChange } from '../../models/Notifications';
import { User } from '../../models/User';
import type mongoose from 'mongoose';


// Moves a repeating reminder to its next time after `now`, so it can never fire twice for the same moment.
export function nextOccurrence(from: Date, repeat: 'monthly' | 'yearly', now: Date): Date {
  const next = new Date(from.getTime());
  let guard = 0;
  while (next <= now && guard++ < 1200) {
    if (repeat === 'monthly') next.setUTCMonth(next.getUTCMonth() + 1);
    else next.setUTCFullYear(next.getUTCFullYear() + 1);
  }
  return next;
}

const isDuplicate = (error: unknown) => typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;

// Turns this user's due reminders into in-app notifications. Safe to call as often as you like: each reminder
// time produces at most one notification (unique key), so a page load, a retry or the scheduled job cannot duplicate it.
export async function evaluateUserReminders(userId: string | mongoose.Types.ObjectId, now: Date = new Date()): Promise<number> {
  const due = await Reminder.find({ userId, enabled: true, remindAt: { $lte: now } }).limit(100);
  if (!due.length) return 0;
  const profile = await BorrowerProfile.findOne({ userId }).select('notifications');
  const wantsEmail = profile?.notifications?.email === true;
  const wantsInApp = profile?.notifications?.inApp !== false;
  let created = 0;
  for (const reminder of due) {
    if (reminder.lastFiredAt && reminder.lastFiredAt >= reminder.remindAt) continue;
    if (wantsInApp || wantsEmail) {
      try {
        await Notification.create({
          userId,
          kind: 'reminder',
          title: reminder.title,
          body: reminder.note,
          link: reminder.actionId ? '/actions' : '/reminders',
          dedupeKey: `reminder:${reminder._id}:${reminder.remindAt.toISOString()}`,
          delivery: { inApp: 'delivered', email: wantsEmail ? 'pending' : 'disabled' },
        });
        created++;
      } catch (error) {
        if (!isDuplicate(error)) throw error;
      }
    }
    reminder.lastFiredAt = now;
    if (reminder.repeat !== 'none') reminder.remindAt = nextOccurrence(reminder.remindAt, reminder.repeat, now);
    await reminder.save();
  }
  return created;
}

// Sends the emails that notifications are waiting on. A failure is recorded and never affects the in-app copy.
export async function deliverPendingEmails(limit = 50): Promise<{ sent: number; failed: number; notConfigured: number }> {
  const pending = await Notification.find({ 'delivery.email': 'pending' }).limit(limit);
  const totals = { sent: 0, failed: 0, notConfigured: 0 };
  for (const notification of pending) {
    const user = await User.findById(notification.userId).select('email status');
    if (!user || user.status !== 'active') {
      notification.delivery.email = 'failed';
    } else {
      try {
        await sendReminderEmail(user.email, notification.title, notification.body || notification.title);
        notification.delivery.email = 'sent';
        totals.sent++;
      } catch (error) {
        const message = error instanceof Error ? error.message : '';
        const notConfigured = /not configured|must be configured|requires/i.test(message);
        notification.delivery.email = notConfigured ? 'not-configured' : 'failed';
        if (notConfigured) totals.notConfigured++;
        else totals.failed++;
      }
    }
    await notification.save();
  }
  return totals;
}

export async function runScheduledJob(now: Date = new Date()): Promise<{ users: number; notifications: number; email: Awaited<ReturnType<typeof deliverPendingEmails>> }> {
  const userIds = await Reminder.distinct('userId', { enabled: true, remindAt: { $lte: now } });
  let notifications = 0;
  for (const userId of userIds) notifications += await evaluateUserReminders(userId, now);
  return { users: userIds.length, notifications, email: await deliverPendingEmails() };
}

export function secretsMatch(provided: string | undefined, expected: string | undefined): boolean {
  if (!provided || !expected || expected.length < 32) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Announces a published rule change to the users whose saved results were made under an older rule version.
export async function notifyRuleChange(changeId: string): Promise<number> {
  const change = await RuleChange.findById(changeId);
  if (!change) return 0;
  // Every active person with access hears about a published change, and is told which of their saved results used earlier rules.
  const now = new Date();
  const pros = await User.find({ status: 'active', ...(access.everyone ? {} : { plan: 'pro', $or: [{ proUntil: { $exists: false } }, { proUntil: null }, { proUntil: { $gt: now } }] }) }).select('_id').limit(10000);
  const older = new Map<string, string[]>();
  for (const Model of [FederalAnalysis, GraduationPlan]) {
    const rows = await Model.find({ ruleVersionId: { $ne: change.ruleVersionId } }).select('userId name').limit(5000);
    for (const row of rows) older.set(String(row.userId), [...(older.get(String(row.userId)) ?? []), row.name]);
  }
  const docs: Partial<INotification>[] = pros.map((u) => {
    const names = older.get(String(u._id)) ?? [];
    return {
      userId: u._id as unknown as mongoose.Types.ObjectId,
      kind: 'rule-change',
      title: `Rules changed: ${change.summary}`,
      body: `${change.whatChanged}\n\nEffective ${change.effectiveDate.toISOString().slice(0, 10)}.\nWhy review: ${change.whyReview}${names.length ? `\nSaved results that used the earlier rules: ${names.slice(0, 5).join(', ')}${names.length > 5 ? ` and ${names.length - 5} more` : ''}. They have not been changed.` : ''}`,
      link: '/federal',
      sourceUrl: change.sourceUrl,
      dedupeKey: `rule-change:${change._id}`,
      delivery: { inApp: 'delivered', email: 'disabled' },
    };
  });
  let inserted = 0;
  if (docs.length) {
    try {
      const result = await Notification.insertMany(docs, { ordered: false });
      inserted = result.length;
    } catch (error) {
      inserted = (error as { insertedDocs?: unknown[] }).insertedDocs?.length ?? 0;
      if (!(error as { writeErrors?: unknown[] }).writeErrors?.length) throw error;
    }
  }
  change.notified = inserted;
  await change.save();
  return inserted;
}

export type { IReminder };
