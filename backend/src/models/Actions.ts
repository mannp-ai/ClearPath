import mongoose, { Schema, Document } from 'mongoose';

export interface IActionItem extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  explanation: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  dueDate?: Date;
  dueSource?: 'user' | 'verified' | 'estimated'; // never presented as an official deadline unless 'verified'
  loanId?: mongoose.Types.ObjectId;
  programId?: mongoose.Types.ObjectId;
  sourceUrl?: string;
  source: 'user' | 'analysis' | 'program' | 'planner';
  status: 'open' | 'done';
  completedAt?: Date;
  dedupeKey?: string; // makes "generate" idempotent: the same suggestion is never stored twice
  createdAt: Date;
  updatedAt: Date;
}

const ActionItemSchema = new Schema<IActionItem>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    explanation: { type: String, default: '', maxlength: 1000 },
    reason: { type: String, default: '', maxlength: 600 },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    dueDate: Date,
    dueSource: { type: String, enum: ['user', 'verified', 'estimated'] },
    loanId: { type: Schema.Types.ObjectId, ref: 'Loan' },
    programId: { type: Schema.Types.ObjectId, ref: 'Program' },
    sourceUrl: { type: String, maxlength: 500 },
    source: { type: String, enum: ['user', 'analysis', 'program', 'planner'], default: 'user' },
    status: { type: String, enum: ['open', 'done'], default: 'open', index: true },
    completedAt: Date,
    dedupeKey: { type: String, maxlength: 120 },
  },
  { timestamps: true },
);

ActionItemSchema.index({ userId: 1, dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } });

export const ActionItem = mongoose.model<IActionItem>('ActionItem', ActionItemSchema);
