import { NotificationModel, INotification } from '../models/Notification';
import { ActivityLogModel, IActivityLog } from '../models/ActivityLog';

export const createNotification = async (params: {
  title: string;
  message: string;
  type?: INotification['type'];
  transporterId?: string;
  companyId?: string;
}): Promise<INotification> => {
  const notif = new NotificationModel({
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: params.title,
    message: params.message,
    type: params.type || 'alert',
    transporterId: params.transporterId,
    companyId: params.companyId,
    isRead: false,
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
  });
  return notif.save();
};

export const createActivityLog = async (params: {
  type: string;
  description: string;
  role: string;
  amount?: number;
  meta?: Record<string, any>;
}): Promise<IActivityLog> => {
  const log = new ActivityLogModel({
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type: params.type,
    description: params.description,
    role: params.role,
    amount: params.amount,
    meta: params.meta,
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
  });
  return log.save();
};
