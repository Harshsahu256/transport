import mongoose, { Document, Schema } from 'mongoose';

export interface IActivityLog extends Document {
  id: string;
  type: string;
  description: string;
  timestamp: string;
  role: string;
  amount?: number;
  meta?: Record<string, any>;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    id: { type: String, required: true, unique: true, index: true },
    type: { type: String, required: true },
    description: { type: String, required: true },
    timestamp: { type: String, default: () => new Date().toISOString().replace('T', ' ').substring(0, 19) },
    role: { type: String, required: true },
    amount: { type: Number },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const ActivityLogModel =
  mongoose.models.ActivityLog || mongoose.model<IActivityLog>('ActivityLog', activityLogSchema);

