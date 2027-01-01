import mongoose, { Schema } from 'mongoose';

// Daily counters only: no person, IP address or cookie id is stored here.
const MetricSchema = new Schema({
  day: { type: String, required: true }, // YYYY-MM-DD, Indian time
  kind: { type: String, enum: ['view', 'visit', 'error', 'hour', 'entry', 'device', 'browser', 'system', 'speed'], required: true },
  key: { type: String, required: true },
  count: { type: Number, default: 0 },
});
MetricSchema.index({ day: 1, kind: 1, key: 1 }, { unique: true });

const FeedbackSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  message: { type: String, default: '' },
  page: { type: String, default: '' },
}, { timestamps: { createdAt: true, updatedAt: false } });

export const Metric = mongoose.model('Metric', MetricSchema);
export const Feedback = mongoose.model('Feedback', FeedbackSchema);
