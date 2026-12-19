import mongoose, { Schema } from 'mongoose';

export const CONTENT_TYPES = ['page', 'post', 'job', 'partner', 'testimonial', 'faq', 'lesson', 'team'] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

// One collection for everything an administrator writes; `type` says which fields matter.
const ContentSchema = new Schema({
  type: { type: String, enum: CONTENT_TYPES, required: true },
  slug: { type: String, required: true },
  title: { type: String, required: true },
  summary: { type: String, default: '' },
  body: { type: String, default: '' },
  category: { type: String, default: '' },
  image: { type: String, default: '' }, // media key
  url: { type: String, default: '' }, // partner website
  location: { type: String, default: '' },
  employmentType: { type: String, default: '' },
  authorName: { type: String, default: '' },
  rating: { type: Number, default: 0 }, // testimonial: 0 = unrated, 1-5 stars
  consent: { type: Boolean, default: false }, // testimonial: the person agreed to publication
  verified: { type: Boolean, default: false }, // partner: the relationship has been confirmed
  order: { type: Number, default: 0 },
  // Learn lessons
  stage: { type: Number, default: 0 }, // roadmap stage 1-5; 0 = not on the roadmap
  minutes: { type: Number, default: 0 },
  takeaways: { type: String, default: '' },
  related: { type: String, default: '' }, // lesson slugs, comma separated
  tool: { type: String, default: '' }, // interactive tool shown with the lesson
  sources: { type: String, default: '' }, // one "Label | https://…" per line
  reviewedAt: { type: String, default: '' }, // YYYY-MM-DD a person last checked the facts
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  publishedAt: Date,
  seoTitle: { type: String, default: '' },
  seoDescription: { type: String, default: '' },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
ContentSchema.index({ type: 1, slug: 1 }, { unique: true });
ContentSchema.index({ type: 1, status: 1, order: 1 });

// File metadata; the bytes live in GridFS (bucket "cmsfiles"). `key` is random so addresses cannot be guessed.
const MediaSchema = new Schema({
  key: { type: String, required: true, unique: true },
  filename: { type: String, required: true },
  mime: { type: String, required: true },
  size: { type: Number, required: true },
  purpose: { type: String, enum: ['media', 'resume'], required: true },
  fileId: { type: Schema.Types.ObjectId, required: true },
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

const EnquirySchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ['new', 'read', 'closed'], default: 'new' },
}, { timestamps: true });

const ApplicationSchema = new Schema({
  jobId: { type: Schema.Types.ObjectId, ref: 'Content', required: true },
  jobTitle: { type: String, required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  message: { type: String, default: '' },
  resume: { type: Schema.Types.ObjectId, ref: 'Media', required: true },
  status: { type: String, enum: ['new', 'reviewing', 'closed'], default: 'new' },
}, { timestamps: true });

export const Content = mongoose.model('Content', ContentSchema);
export const Media = mongoose.model('Media', MediaSchema);
export const Enquiry = mongoose.model('Enquiry', EnquirySchema);
export const Application = mongoose.model('Application', ApplicationSchema);
