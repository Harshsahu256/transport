import { Request, Response } from 'express';
import { SuperAdminService } from '../services/superAdmin.service';
import { PaymentService } from '../services/payment.service';
import { ReportService } from '../services/report.service';
import { sendSuccess, sendError } from '../utils/apiResponse';

export class SuperAdminController {
  static async getDashboard(_req: Request, res: Response): Promise<void> {
    try {
      const data = await SuperAdminService.getDashboard();
      sendSuccess(res, data);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async getCompanies(req: Request, res: Response): Promise<void> {
    try {
      const companies = await SuperAdminService.getCompanies({
        status: req.query.status as string,
        search: req.query.search as string,
      });
      sendSuccess(res, companies);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async onboardCompany(req: Request, res: Response): Promise<void> {
    try {
      const company = await SuperAdminService.onboardCompany(req.body);
      sendSuccess(res, company, 'Company onboarded successfully.', 201);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async updateCompany(req: Request, res: Response): Promise<void> {
    try {
      const company = await SuperAdminService.updateCompany(req.params.id, req.body);
      sendSuccess(res, company, 'Company updated successfully.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async suspendCompany(req: Request, res: Response): Promise<void> {
    try {
      const company = await SuperAdminService.suspendCompany(req.params.id, req.body.reason || 'Policy violation');
      sendSuccess(res, company, 'Company and linked user accounts suspended.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async activateCompany(req: Request, res: Response): Promise<void> {
    try {
      const company = await SuperAdminService.activateCompany(req.params.id);
      sendSuccess(res, company, 'Company activated.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async getTransporters(req: Request, res: Response): Promise<void> {
    try {
      const transporters = await SuperAdminService.getTransporters({
        status: req.query.status as string,
        companyId: req.query.companyId as string,
      });
      sendSuccess(res, transporters);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async suspendTransporter(req: Request, res: Response): Promise<void> {
    try {
      const transporter = await SuperAdminService.suspendTransporter(req.params.id, req.body.reason);
      sendSuccess(res, transporter, 'Transporter suspended successfully.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async activateTransporter(req: Request, res: Response): Promise<void> {
    try {
      const transporter = await SuperAdminService.activateTransporter(req.params.id);
      sendSuccess(res, transporter, 'Transporter restored to Active status.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async getPackages(_req: Request, res: Response): Promise<void> {
    try {
      const packages = await SuperAdminService.getPackages();
      sendSuccess(res, packages);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async createPackage(req: Request, res: Response): Promise<void> {
    try {
      const pkg = await SuperAdminService.createPackage(req.body);
      sendSuccess(res, pkg, 'Billing package created successfully.', 201);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async updatePackage(req: Request, res: Response): Promise<void> {
    try {
      const pkg = await SuperAdminService.updatePackage(req.params.id, req.body);
      sendSuccess(res, pkg, 'Billing package updated.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async togglePackageStatus(req: Request, res: Response): Promise<void> {
    try {
      const pkg = await SuperAdminService.togglePackageStatus(req.params.id);
      sendSuccess(res, pkg, `Billing package status updated to ${pkg.status}.`);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async updateRegistrationFee(req: Request, res: Response): Promise<void> {
    try {
      const updated = await SuperAdminService.updateRegistrationFee(Number(req.body.registrationFee) || 25000);
      sendSuccess(res, updated, 'Registration fee updated successfully.');
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async getLedger(_req: Request, res: Response): Promise<void> {
    try {
      const ledger = await SuperAdminService.getLedger();
      sendSuccess(res, ledger);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async getLogs(_req: Request, res: Response): Promise<void> {
    try {
      const logs = await SuperAdminService.getLogs();
      sendSuccess(res, logs);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 500);
    }
  }

  static async getReports(req: Request, res: Response): Promise<void> {
    try {
      const result = await ReportService.generateReport(req.params.reportType, req.query);
      sendSuccess(res, result);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }

  static async verifyPaymentWebhook(req: Request, res: Response): Promise<void> {
    try {
      const { companyId, transactionId, amount } = req.body;
      const result = await PaymentService.verifyCompanyRegistrationPayment(companyId, transactionId, amount);
      sendSuccess(res, result);
    } catch (err: any) {
      sendError(res, err.message, err.statusCode || 400);
    }
  }
}
