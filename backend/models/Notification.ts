import mongoose, { Document, Schema } from 'mongoose';

export interface INotification extends Document {
  id: string;
  transporterId?: string;
  companyId?: string;
  title: string;
  message: string;
  type: 'shipment' | 'fleet' | 'delivery' | 'complaint' | 'package' | 'credit' | 'alert';
  timestamp: string;
  isRead: boolean;
}

const notificationSchema = new Schema<INotification>(
  {
    id: { type: String, required: true, unique: true, index: true },
    transporterId: { type: String, index: true },
    companyId: { type: String, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['shipment', 'fleet', 'delivery', 'complaint', 'package', 'credit', 'alert'],
      default: 'alert',
    },
    timestamp: { type: String, default: () => new Date().toISOString().replace('T', ' ').substring(0, 19) },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const NotificationModel =
  mongoose.models.Notification || mongoose.model<INotification>('Notification', notificationSchema);

