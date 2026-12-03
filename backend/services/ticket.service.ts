import { TicketModel, ITicket } from '../models/Ticket';
import { ShipmentModel } from '../models/Shipment';
import { generateNextTicketNumber } from '../utils/ticketNumber';
import { createNotification, createActivityLog } from './notification.service';
import { TicketCategoryType, TicketPriorityType } from '../constants';

export class TicketService {
  /**
   * Raise a new discrepancy ticket
   */
  static async raiseTicket(params: {
    lrNumber: string;
    category: TicketCategoryType;
    priority: TicketPriorityType;
    remarks: string;
    attachments?: any[];
    transporterId: string;
    transporterName: string;
    companyId: string;
    companyName: string;
    raisedBy: string;
    role: string;
  }): Promise<ITicket> {
    const shipment = await ShipmentModel.findOne({ lrNumber: params.lrNumber });
    if (!shipment) {
      throw new Error(`Shipment with LR number '${params.lrNumber}' not found.`);
    }

    const ticketNumber = await generateNextTicketNumber();
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const ticket = new TicketModel({
      id: `tkt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      ticketNumber,
      lrNumber: params.lrNumber,
      category: params.category,
      priority: params.priority,
      remarks: params.remarks,
      attachments: params.attachments || [],
      status: 'Open',
      companyId: params.companyId || shipment.companyId,
      companyName: params.companyName || shipment.companyName,
      transporterId: params.transporterId || shipment.transporterId,
      transporterName: params.transporterName || shipment.transporterName,
      raisedBy: params.raisedBy,
      remarksHistory: [],
      timeline: [
        {
          action: 'Created',
          text: `Ticket #${ticketNumber} created for LR ${params.lrNumber} (${params.category})`,
          timestamp,
          updatedBy: params.raisedBy,
          role: params.role,
        },
      ],
      createdAt: new Date().toISOString().split('T')[0],
    });

    await ticket.save();

    // Mark shipment as having an open ticket
    shipment.hasOpenTicket = true;
    await shipment.save();

    // Notifications & Logs
    await createNotification({
      title: `Discrepancy Raised: #${ticketNumber}`,
      message: `${params.category} ticket filed on LR #${params.lrNumber}. Priority: ${params.priority}`,
      type: 'complaint',
      transporterId: ticket.transporterId,
      companyId: ticket.companyId,
    });

    await createActivityLog({
      type: 'Ticket Created',
      description: `Discrepancy Ticket #${ticketNumber} filed by ${params.raisedBy}`,
      role: params.role,
    });

    return ticket;
  }

  /**
   * Start investigation (Open -> In Investigation)
   */
  static async startInvestigation(ticketId: string, updatedBy: string, role: string): Promise<ITicket> {
    const ticket = await TicketModel.findOne({ id: ticketId });
    if (!ticket) throw new Error('Ticket not found.');

    if (ticket.status !== 'Open') {
      throw new Error(`Cannot start investigation. Ticket is currently in '${ticket.status}' status.`);
    }

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    ticket.status = 'In Investigation';
    ticket.timeline.unshift({
      action: 'Investigation Started',
      text: `Formal internal dispute investigation initiated by ${updatedBy}`,
      timestamp,
      updatedBy,
      role,
    });

    await ticket.save();
    return ticket;
  }

  /**
   * Add remark to ticket
   */
  static async addRemark(ticketId: string, remarkText: string, author: string, role: string): Promise<ITicket> {
    const ticket = await TicketModel.findOne({ id: ticketId });
    if (!ticket) throw new Error('Ticket not found.');

    if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
      throw new Error('Cannot add remark. Ticket is already resolved and locked.');
    }

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    ticket.remarksHistory.push({
      text: remarkText,
      timestamp,
      author,
    });

    ticket.timeline.unshift({
      action: 'Remark Added',
      text: remarkText,
      timestamp,
      updatedBy: author,
      role,
    });

    await ticket.save();
    return ticket;
  }

  /**
   * Escalate ticket to Logistics Company
   */
  static async escalateTicket(ticketId: string, reason: string, updatedBy: string, role: string): Promise<ITicket> {
    const ticket = await TicketModel.findOne({ id: ticketId });
    if (!ticket) throw new Error('Ticket not found.');

    if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
      throw new Error('Ticket is already resolved.');
    }
    if (ticket.status === 'Escalated to Company') {
      throw new Error('Ticket is already escalated to Company.');
    }

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    ticket.status = 'Escalated to Company';
    ticket.escalatedAt = timestamp;
    ticket.escalationReason = reason;

    ticket.timeline.unshift({
      action: 'Escalated to Company',
      text: `Escalated to ${ticket.companyName}: ${reason}`,
      timestamp,
      updatedBy,
      role,
    });

    await ticket.save();

    await createNotification({
      title: `Dispute Escalated: #${ticket.ticketNumber}`,
      message: `Transporter escalated ticket #${ticket.ticketNumber} to your management. Reason: ${reason}`,
      type: 'complaint',
      companyId: ticket.companyId,
    });

    await createActivityLog({
      type: 'Ticket Escalated',
      description: `Ticket #${ticket.ticketNumber} escalated to company: ${reason}`,
      role,
    });

    return ticket;
  }

  /**
   * Resolve ticket (Company or Transporter)
   */
  static async resolveTicket(ticketId: string, notes: string, resolvedBy: string, role: string): Promise<ITicket> {
    const ticket = await TicketModel.findOne({ id: ticketId });
    if (!ticket) throw new Error('Ticket not found.');

    if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
      throw new Error('Ticket is already resolved.');
    }

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    ticket.status = 'Resolved';
    ticket.resolutionNotes = notes;
    ticket.resolvedBy = resolvedBy;
    ticket.resolvedAt = timestamp;

    ticket.timeline.unshift({
      action: 'Resolved',
      text: `Discrepancy settled and closed: ${notes}`,
      timestamp,
      updatedBy: resolvedBy,
      role,
    });

    await ticket.save();

    // Check if shipment has any remaining unresolved tickets
    const remainingOpenTickets = await TicketModel.countDocuments({
      lrNumber: ticket.lrNumber,
      status: { $in: ['Open', 'In Investigation', 'Escalated to Company'] },
    });

    if (remainingOpenTickets === 0) {
      await ShipmentModel.updateOne({ lrNumber: ticket.lrNumber }, { hasOpenTicket: false });
    }

    await createNotification({
      title: `Ticket #${ticket.ticketNumber} Resolved`,
      message: `Discrepancy on LR #${ticket.lrNumber} has been resolved by ${resolvedBy}.`,
      type: 'complaint',
      transporterId: ticket.transporterId,
      companyId: ticket.companyId,
    });

    await createActivityLog({
      type: 'Ticket Resolved',
      description: `Ticket #${ticket.ticketNumber} marked resolved by ${resolvedBy}`,
      role,
    });

    return ticket;
  }
}
