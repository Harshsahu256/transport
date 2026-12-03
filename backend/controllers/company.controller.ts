import { Request, Response } from 'express';
import { CompanyService } from '../services/company.service';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class CompanyController {
  static async getDashboard(req: Request, res: Response): Promise<void> {
    try {
      const companyId = req.tenant?.companyId;
      if (!companyId) {
        sendError(res, 'Tenant company ID missing.', 403);
        return;
      }
      const data = await CompanyService.getDashboard(companyId);
      sendSuccess(res, data);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async getShipments(req: Request, res: Response): Promise<void> {
    try {
      const companyId = req.tenant?.companyId!;
      const shipments = await CompanyService.getShipments(companyId, {
        status: req.query.status as string,
        search: req.query.search as string,
      });
      sendSuccess(res, shipments);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async createShipment(req: Request, res: Response): Promise<void> {
    try {
      const companyId = req.tenant?.companyId!;
      const { shipment, transporterName } = await CompanyService.createShipment(companyId, req.body, {
        name: req.user?.name,
        role: req.user?.role,
      });
      sendSuccess(
        res,
        shipment,
        `Shipment and LR #${shipment.lrNumber} created successfully. 1 Credit deducted from ${transporterName}.`,
        201
      );
    } catch (err: any) {
      sendError(res, err.message || 'Failed to create shipment.', err.statusCode || 400);
    }
  }

  static async cancelShipment(req: Request, res: Response): Promise<void> {
    try {
      const shipment = await CompanyService.cancelShipment(
        req.params.id,
        req.body.reason || 'Cancelled by Company Manager',
        { name: req.user?.name, role: req.user?.role }
      );
      sendSuccess(res, shipment, 'Shipment cancelled and 1 credit refunded to transporter.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async getTransporters(req: Request, res: Response): Promise<void> {
    try {
      const companyId = req.tenant?.companyId!;
      const transporters = await CompanyService.getTransporters(companyId);
      sendSuccess(res, transporters);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async addTransporter(req: Request, res: Response): Promise<void> {
    try {
      const companyId = req.tenant?.companyId!;
      const result = await CompanyService.addTransporter(companyId, req.body, {
        name: req.user?.name,
        role: req.user?.role,
      });
      sendSuccess(
        res,
        result,
        `Transporter '${result.transporter.name}' onboarded successfully.`,
        201
      );
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async sendConnectionRequest(req: Request, res: Response): Promise<void> {
    try {
      const companyId = req.tenant?.companyId!;
      const request = await CompanyService.sendConnectionRequest(companyId, req.body.transporterUniqueId);
      sendSuccess(res, request, 'Connection request sent to transporter.', 201);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async getConnectionRequests(req: Request, res: Response): Promise<void> {
    try {
      const companyId = req.tenant?.companyId!;
      const list = await CompanyService.getConnectionRequests(companyId);
      sendSuccess(res, list);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async resetTransporterPassword(req: Request, res: Response): Promise<void> {
    try {
      const companyId = req.tenant?.companyId!;
      const result = await CompanyService.resetTransporterPassword(companyId, req.params.id, {
        name: req.user?.name,
        role: req.user?.role,
      });
      sendSuccess(res, result, `Temporary password generated and sent to ${result.sentToEmail}.`);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async getTransportInvoices(req: Request, res: Response): Promise<void> {
    try {
      const companyId = req.tenant?.companyId!;
      const data = await CompanyService.getTransportInvoices(companyId, req.query.transporterId as string);
      sendSuccess(res, data);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async syncErp(req: Request, res: Response): Promise<void> {
    try {
      const companyId = req.tenant?.companyId!;
      const result = await CompanyService.syncErp(companyId, {
        name: req.user?.name,
        role: req.user?.role,
      });
      sendSuccess(res, result, 'ERP / Tally / SAP sync completed successfully.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }
}
