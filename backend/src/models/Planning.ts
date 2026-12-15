import mongoose, { Schema, Document } from 'mongoose';

// Saved results of the three calculators. Each keeps the inputs, the results and the rule version that produced
// them, so an old result stays reproducible and is never silently recalculated under newer rules.
interface Saved extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  ruleVersionId: string;
  inputs: Record<string, unknown>;
  results: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const shape = {
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  inputs: { type: Schema.Types.Mixed, required: true },
  results: { type: Schema.Types.Mixed, required: true },
};

export type IFederalAnalysis = Saved;
export const FederalAnalysis = mongoose.model<Saved>(
  'FederalAnalysis',
  new Schema<Saved>({ ...shape, ruleVersionId: { type: String, required: true, index: true } }, { timestamps: true }),
);

export type IGraduationPlan = Saved;
export const GraduationPlan = mongoose.model<Saved>(
  'GraduationPlan',
  new Schema<Saved>({ ...shape, ruleVersionId: { type: String, required: true, index: true } }, { timestamps: true }),
);

export type IWindfallScenario = Omit<Saved, 'ruleVersionId'>;
export const WindfallScenario = mongoose.model<IWindfallScenario>(
  'WindfallScenario',
  new Schema<IWindfallScenario>(shape, { timestamps: true }),
);
