import mongoose, { Document, Schema } from 'mongoose';
import { TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUSES, TicketCategoryType, TicketPriorityType, TicketStatusType } from '../constants';

export interface ITicketRemark {
  text: string;
  timestamp: string;
  author: string;
}

export interface ITicketAttachment {
  id?: string;
  name: string;
  type: string;
  size: number;
  url: string;
}

export interface ITicketTimelineItem {
  id?: string;
  action: 'Created' | 'Investigation Started' | 'Remark Added' | 'Evidence Uploaded' | 'Escalated to Company' | 'Resolved' | 'Closed';
  text: string;
  timestamp: string;
  updatedBy: string;
  role: string;
}

export interface ITicket extends Document {
  id: string;
  ticketNumber: string;
  lrNumber: string;
  category: TicketCategoryType;
  remarks: string;
  photoUrl?: string;
  attachments: (string | ITicketAttachment)[];
  priority: TicketPriorityType;
  status: TicketStatusType;
  companyId: string;
  companyName: string;
  transporterId: string;
  transporterName: string;
  raisedBy: string;
  resolutionNotes?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  escalatedAt?: string;
  escalationReason?: string;
  remarksHistory: ITicketRemark[];
  timeline: ITicketTimelineItem[];
  createdAt: string;
}

const remarkSchema = new Schema<ITicketRemark>(
  {
    text: { type: String, required: true },
    timestamp: { type: String, required: true },
    author: { type: String, required: true },
  },
  { _id: false }
);

const timelineSchema = new Schema<ITicketTimelineItem>(
  {
    id: { type: String },
    action: { type: String, required: true },
    text: { type: String, required: true },
    timestamp: { type: String, required: true },
    updatedBy: { type: String, required: true },
    role: { type: String, required: true },
  },
  { _id: false }
);

const ticketSchema = new Schema<ITicket>(
  {
    id: { type: String, required: true, unique: true, index: true },
    ticketNumber: { type: String, required: true, unique: true, index: true },
    lrNumber: { type: String, required: true, index: true },
    category: { type: String, required: true, enum: TICKET_CATEGORIES },
    remarks: { type: String, required: true },
    photoUrl: { type: String },
    attachments: [{ type: Schema.Types.Mixed }],
    priority: { type: String, required: true, enum: TICKET_PRIORITIES },
    status: { type: String, required: true, enum: TICKET_STATUSES, default: 'Open', index: true },
    companyId: { type: String, required: true, index: true },
    companyName: { type: String, required: true },
    transporterId: { type: String, required: true, index: true },
    transporterName: { type: String, required: true },
    raisedBy: { type: String, default: 'User' },
    resolutionNotes: { type: String },
    resolvedBy: { type: String },
    resolvedAt: { type: String },
    escalatedAt: { type: String },
    escalationReason: { type: String },
    remarksHistory: [remarkSchema],
    timeline: [timelineSchema],
    createdAt: { type: String, default: () => new Date().toISOString().split('T')[0] },
  },
  { timestamps: true }
);

export const TicketModel = mongoose.models.Ticket || mongoose.model<ITicket>('Ticket', ticketSchema);
