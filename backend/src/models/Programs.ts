import mongoose, { Schema, Document } from 'mongoose';

// Forgiveness, assistance and benefit programs. Managed by administrators: nothing about a program is hard-coded
// in the frontend, every program carries its official source and the date someone last checked it.
export interface IProgram extends Document {
  slug: string;
  name: string;
  category: 'federal' | 'state' | 'employer';
  description: string;
  eligibility: {
    states: string[]; // empty = nationwide
    employerTypes: string[];
    occupationKeywords: string[];
    requiresPublicServiceJob: boolean;
    loanTypes: string[];
    minYearsService?: number;
    other: string[]; // criteria this tool cannot check; shown to the person to confirm
  };
  benefit: string;
  requirements: string[];
  limitations: string[];
  deadline?: { date: Date; note: string };
  applyUrl?: string;
  sourceUrl: string;
  lastVerified: Date;
  status: 'active' | 'review' | 'retired'; // review = listed with a warning that details are not fully verified
  createdAt: Date;
  updatedAt: Date;
}

const ProgramSchema = new Schema<IProgram>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, match: /^[a-z0-9-]{2,80}$/ },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: String, enum: ['federal', 'state', 'employer'], required: true, index: true },
    description: { type: String, required: true, maxlength: 2000 },
    eligibility: {
      states: [{ type: String, uppercase: true, match: /^[A-Z]{2}$/ }],
      employerTypes: [{ type: String, maxlength: 40 }],
      occupationKeywords: [{ type: String, lowercase: true, maxlength: 60 }],
      requiresPublicServiceJob: { type: Boolean, default: false },
      loanTypes: [{ type: String, maxlength: 40 }],
      minYearsService: { type: Number, min: 0, max: 60 },
      other: [{ type: String, maxlength: 400 }],
    },
    benefit: { type: String, required: true, maxlength: 1000 },
    requirements: [{ type: String, maxlength: 400 }],
    limitations: [{ type: String, maxlength: 400 }],
    deadline: { date: Date, note: { type: String, maxlength: 300 } },
    applyUrl: { type: String, maxlength: 500 },
    sourceUrl: { type: String, required: true, maxlength: 500 },
    lastVerified: { type: Date, required: true },
    status: { type: String, enum: ['active', 'review', 'retired'], default: 'review', index: true },
  },
  { timestamps: true },
);

export const Program = mongoose.model<IProgram>('Program', ProgramSchema);

// What the person tells us for matching. Deliberately small: no SSN, no account numbers, no passwords.
export interface IBorrowerProfile extends Document {
  userId: mongoose.Types.ObjectId;
  state?: string;
  employerType?: string;
  employerName?: string;
  occupation?: string;
  publicServiceJob?: 'yes' | 'no' | 'unsure';
  fullTime?: boolean;
  yearsOfService?: number;
  loanTypes: string[];
  notifications: { inApp: boolean; email: boolean; timezone: string };
  createdAt: Date;
  updatedAt: Date;
}

const BorrowerProfileSchema = new Schema<IBorrowerProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    state: { type: String, uppercase: true, match: /^[A-Z]{2}$/ },
    employerType: { type: String, maxlength: 40 },
    employerName: { type: String, maxlength: 120 },
    occupation: { type: String, maxlength: 120 },
    publicServiceJob: { type: String, enum: ['yes', 'no', 'unsure'] },
    fullTime: Boolean,
    yearsOfService: { type: Number, min: 0, max: 60 },
    loanTypes: [{ type: String, maxlength: 40 }],
    notifications: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
      timezone: { type: String, default: 'UTC', maxlength: 60 },
    },
  },
  { timestamps: true },
);

export const BorrowerProfile = mongoose.model<IBorrowerProfile>('BorrowerProfile', BorrowerProfileSchema);
