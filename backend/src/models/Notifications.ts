import mongoose, { Schema, Document } from 'mongoose';

export const REMINDER_TYPES = ['recertification', 'deadline', 'repayment-start', 'grace-end', 'program-deadline', 'action', 'incomplete-action', 'loan-review', 'custom'] as const;

export interface IReminder extends Document {
  userId: mongoose.Types.ObjectId;
  type: (typeof REMINDER_TYPES)[number];
  title: string;
  note: string;
  remindAt: Date; // stored in UTC; the person's timezone is only for showing and entering it
  repeat: 'none' | 'monthly' | 'yearly';
  enabled: boolean;
  actionId?: mongoose.Types.ObjectId;
  lastFiredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ReminderSchema = new Schema<IReminder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: REMINDER_TYPES, default: 'custom' },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    note: { type: String, default: '', maxlength: 600 },
    remindAt: { type: Date, required: true },
    repeat: { type: String, enum: ['none', 'monthly', 'yearly'], default: 'none' },
    enabled: { type: Boolean, default: true },
    actionId: { type: Schema.Types.ObjectId, ref: 'ActionItem' },
    lastFiredAt: Date,
  },
  { timestamps: true },
);
ReminderSchema.index({ enabled: 1, remindAt: 1 });

export const Reminder = mongoose.model<IReminder>('Reminder', ReminderSchema);

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  kind: 'reminder' | 'rule-change';
  title: string;
  body: string;
  link?: string;
  sourceUrl?: string;
  readAt?: Date;
  dedupeKey: string;
  delivery: { inApp: 'delivered'; email: 'disabled' | 'pending' | 'not-configured' | 'sent' | 'failed' };
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: ['reminder', 'rule-change'], required: true },
    title: { type: String, required: true, maxlength: 200 },
    body: { type: String, default: '', maxlength: 2000 },
    link: { type: String, maxlength: 300 },
    sourceUrl: { type: String, maxlength: 500 },
    readAt: Date,
    dedupeKey: { type: String, required: true, maxlength: 160 },
    delivery: {
      inApp: { type: String, default: 'delivered' },
      email: { type: String, enum: ['disabled', 'pending', 'not-configured', 'sent', 'failed'], default: 'disabled' },
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
// One notification per user per event, however many times the checker runs.
NotificationSchema.index({ userId: 1, dedupeKey: 1 }, { unique: true });

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);

// A published change to the federal rules. Publishing one notifies users whose saved results used an older version.
export interface IRuleChange extends Document {
  ruleVersionId: string;
  summary: string;
  whatChanged: string;
  effectiveDate: Date;
  whyReview: string;
  sourceUrl: string;
  publishedBy: mongoose.Types.ObjectId;
  notified: number;
  createdAt: Date;
}

export const RuleChange = mongoose.model<IRuleChange>(
  'RuleChange',
  new Schema<IRuleChange>(
    {
      ruleVersionId: { type: String, required: true },
      summary: { type: String, required: true, maxlength: 200 },
      whatChanged: { type: String, required: true, maxlength: 1500 },
      effectiveDate: { type: Date, required: true },
      whyReview: { type: String, required: true, maxlength: 600 },
      sourceUrl: { type: String, required: true, maxlength: 500 },
      publishedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      notified: { type: Number, default: 0 },
    },
    { timestamps: { createdAt: true, updatedAt: false } },
  ),
);
