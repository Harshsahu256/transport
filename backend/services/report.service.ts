import { ShipmentModel } from '../models/Shipment';
import { VehicleModel } from '../models/Vehicle';
import { DriverModel } from '../models/Driver';
import { TicketModel } from '../models/Ticket';
import { CreditLogModel } from '../models/CreditLedger';

export class ReportService {
  /**
   * Fetch structured report data based on report type and filter parameters
   */
  static async generateReport(
    reportType: string,
    filters: {
      transporterId?: string;
      companyId?: string;
      status?: string;
      fromDate?: string;
      toDate?: string;
      search?: string;
    }
  ): Promise<{ data: any[]; summary: Record<string, any>; columns: string[] }> {
    const { transporterId, companyId, status, fromDate, toDate } = filters;

    switch (reportType) {
      case 'shipment-allocation': {
        const query: any = {};
        if (transporterId) query.transporterId = transporterId;
        if (companyId) query.companyId = companyId;
        if (status && status !== 'All') query.status = status;
        if (fromDate && toDate) query.createdAt = { $gte: fromDate, $lte: toDate };

        const shipments = await ShipmentModel.find(query).sort({ createdAt: -1 });

        const summary = {
          total: shipments.length,
          pending: shipments.filter((s) => s.status === 'Allocated' || s.status === 'Allocated to Transporter').length,
          pickedUp: shipments.filter((s) => s.status === 'Picked Up').length,
          inTransit: shipments.filter((s) => s.status === 'In Transit').length,
          outForDelivery: shipments.filter((s) => s.status === 'Out for Delivery').length,
          delivered: shipments.filter((s) => s.status === 'Delivered').length,
        };

        const data = shipments.map((s) => ({
          lrNumber: s.lrNumber,
          date: s.createdAt,
          origin: s.origin,
          destination: s.destination,
          weightMt: s.weightMt,
          driver: s.assignedDriverName || 'Unassigned',
          vehicle: s.assignedVehicleReg || 'Unassigned',
          status: s.status,
          freight: `₹${s.freightAmount.toLocaleString('en-IN')}`,
        }));

        return {
          data,
          summary,
          columns: ['LR Number', 'Date', 'Origin', 'Destination', 'Weight (MT)', 'Driver', 'Vehicle', 'Status', 'Freight'],
        };
      }

      case 'driver-utilization': {
        const query: any = {};
        if (transporterId) query.transporterId = transporterId;
        if (status && status !== 'All') query.status = status;

        const drivers = await DriverModel.find(query);
        const allShipments = await ShipmentModel.find(transporterId ? { transporterId } : {});

        const summary = {
          total: drivers.length,
          available: drivers.filter((d) => d.status === 'Available').length,
          onTrip: drivers.filter((d) => d.status === 'On Trip').length,
          offDuty: drivers.filter((d) => d.status === 'Off Duty' || d.status === 'Inactive').length,
        };

        const data = drivers.map((d) => {
          const trips = allShipments.filter((s) => s.assignedDriverId === d.id);
          return {
            name: d.name,
            phone: d.phone,
            dlNumber: d.dlNumber,
            dlExpiry: d.dlExpiry,
            totalTrips: trips.length,
            currentTruck: d.assignedTruckReg || 'None',
            status: d.status,
          };
        });

        return {
          data,
          summary,
          columns: ['Driver Name', 'Phone', 'DL Number', 'DL Expiry', 'Total Trips', 'Current Truck', 'Status'],
        };
      }

      case 'vehicle-utilization': {
        const query: any = {};
        if (transporterId) query.transporterId = transporterId;
        if (status && status !== 'All') query.status = status;

        const vehicles = await VehicleModel.find(query);
        const allShipments = await ShipmentModel.find(transporterId ? { transporterId } : {});

        const summary = {
          total: vehicles.length,
          available: vehicles.filter((v) => v.status === 'Available').length,
          onTrip: vehicles.filter((v) => v.status === 'On Trip').length,
          maintenance: vehicles.filter((v) => v.status === 'Maintenance').length,
        };

        const data = vehicles.map((v) => {
          const trips = allShipments.filter((s) => s.assignedVehicleId === v.id);
          return {
            regNumber: v.regNumber,
            truckType: v.truckType,
            capacityMt: `${v.capacityMt} MT`,
            fitnessExpiry: v.fitnessExpiry,
            totalTrips: trips.length,
            status: v.status,
          };
        });

        return {
          data,
          summary,
          columns: ['Reg Number', 'Truck Type', 'Capacity', 'Fitness Expiry', 'Total Trips', 'Status'],
        };
      }

      case 'otp-verified': {
        const query: any = {};
        if (transporterId) query.transporterId = transporterId;
        if (companyId) query.companyId = companyId;

        const shipments = await ShipmentModel.find(query);
        const summary = {
          total: shipments.length,
          verified: shipments.filter((s) => s.otpStatus === 'Verified').length,
          pending: shipments.filter((s) => s.otpStatus === 'Pending' && !s.isOtpLocked).length,
          locked: shipments.filter((s) => s.isOtpLocked).length,
        };

        const data = shipments.map((s) => ({
          lrNumber: s.lrNumber,
          route: `${s.origin} -> ${s.destination}`,
          driver: s.assignedDriverName || 'N/A',
          otpStatus: s.otpStatus,
          otpVerifiedAt: s.otpVerifiedAt || 'Pending',
          isLocked: s.isOtpLocked ? 'Yes (3 retries)' : 'No',
        }));

        return {
          data,
          summary,
          columns: ['LR Number', 'Route', 'Driver', 'OTP Status', 'Verified At', 'Locked Guard'],
        };
      }

      case 'missing-complaint':
      case 'ticket-resolution': {
        const query: any = {};
        if (transporterId) query.transporterId = transporterId;
        if (companyId) query.companyId = companyId;
        if (status && status !== 'All') query.status = status;

        const tickets = await TicketModel.find(query).sort({ createdAt: -1 });

        const summary = {
          total: tickets.length,
          open: tickets.filter((t) => t.status === 'Open').length,
          investigation: tickets.filter((t) => t.status === 'In Investigation').length,
          escalated: tickets.filter((t) => t.status === 'Escalated to Company').length,
          resolved: tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length,
        };

        const data = tickets.map((t) => ({
          ticketNumber: t.ticketNumber,
          lrNumber: t.lrNumber,
          category: t.category,
          priority: t.priority,
          status: t.status,
          raisedBy: t.raisedBy,
          createdAt: t.createdAt,
          resolvedAt: t.resolvedAt || 'N/A',
          notes: t.resolutionNotes || t.remarks,
        }));

        return {
          data,
          summary,
          columns: ['Ticket No', 'LR Number', 'Category', 'Priority', 'Status', 'Raised By', 'Date', 'Resolved Date', 'Resolution Notes'],
        };
      }

      case 'credit-consumption': {
        const query: any = {};
        if (transporterId) query.transporterId = transporterId;

        const logs = await CreditLogModel.find(query).sort({ createdAt: -1 });
        const summary = {
          totalEntries: logs.length,
          totalDeducted: logs.reduce((acc, curr) => acc + (curr.deducted || 0), 0),
          totalRefunded: logs.reduce((acc, curr) => acc + (curr.refunded || 0), 0),
        };

        const data = logs.map((l) => ({
          date: l.date,
          lrNumber: l.lrNumber || 'N/A',
          type: l.type,
          deducted: l.deducted,
          refunded: l.refunded,
          balanceAfter: l.balanceAfter,
          description: l.description,
        }));

        return {
          data,
          summary,
          columns: ['Date', 'LR Number', 'Type', 'Deducted', 'Refunded', 'Balance After', 'Description'],
        };
      }

      default: {
        return { data: [], summary: {}, columns: [] };
      }
    }
  }

  /**
   * Convert array of JSON records to CSV string
   */
  static convertToCSV(data: any[]): string {
    if (!data || data.length === 0) return '';
    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];

    for (const row of data) {
      const values = headers.map((header) => {
        const val = row[header] === undefined || row[header] === null ? '' : String(row[header]);
        const escaped = val.replace(/"/g, '""');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(','));
    }

    return csvRows.join('\n');
  }
}
