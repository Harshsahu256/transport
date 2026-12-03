import nodemailer from 'nodemailer';
import { ENV } from '../config/env';
import { createActivityLog } from './notification.service';

export interface EmailResult {
  success: boolean;
  messageId: string;
  recipient: string;
  subject: string;
  timestamp: string;
  deliveryMethod: 'smtp' | 'simulated';
  previewHtml?: string;
}

export interface DispatchedEmailRecord {
  id: string;
  type: 'welcome' | 'reset';
  recipient: string;
  subject: string;
  htmlContent: string;
  timestamp: string;
  deliveryStatus: string;
  meta: Record<string, any>;
}

export const emailDispatchHistory: DispatchedEmailRecord[] = [];

export class EmailService {
  private static getTransporter() {
    if (ENV.SMTP_USER && ENV.SMTP_PASS) {
      return nodemailer.createTransport({
        host: ENV.SMTP_HOST,
        port: ENV.SMTP_PORT,
        secure: ENV.SMTP_PORT === 465,
        auth: {
          user: ENV.SMTP_USER,
          pass: ENV.SMTP_PASS,
        },
      });
    }
    return null;
  }

  /**
   * Dispatches official onboarding email with Login ID and Temporary Password
   */
  static async sendTransporterWelcomeEmail(params: {
    recipientEmail: string;
    transporterName: string;
    companyName: string;
    loginId: string;
    tempPassword: string;
    contactPerson?: string;
  }): Promise<EmailResult> {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const messageId = `msg-welcome-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const subject = `Welcome to ProofTrack - Your Fleet Login Credentials for ${params.companyName}`;

    // HTML Email Template
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; background-color: #f8fafc; padding: 24px; color: #1e293b;">
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
          <div style="background-color: #0f172a; padding: 24px; text-align: center; color: #ffffff;">
            <h1 style="margin: 0; font-size: 20px; font-weight: bold; letter-spacing: -0.5px;">ProofTrack Cloud Logistics</h1>
            <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">Multi-Tenant Freight & Dispatch Operating System</p>
          </div>
          
          <div style="padding: 24px;">
            <p style="font-size: 14px; margin-top: 0;">Dear <strong>${params.contactPerson || params.transporterName}</strong>,</p>
            <p style="font-size: 13px; line-height: 1.6; color: #334155;">
              You have been successfully onboarded as an authorized <strong>Transporter Fleet Partner</strong> for <strong>${params.companyName}</strong> on the ProofTrack SaaS platform.
            </p>
            
            <div style="background-color: #f1f5f9; border-radius: 12px; padding: 18px; margin: 20px 0; border: 1px solid #cbd5e1;">
              <h3 style="margin: 0 0 12px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; color: #475569;">Your Confidential Login Credentials</h3>
              <table style="width: 100%; font-size: 13px; border-collapse: collapse;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; width: 140px;">Portal Web Address:</td>
                  <td style="padding: 6px 0; font-weight: bold; color: #4f46e5;">${ENV.CLIENT_URL}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Login ID / Username:</td>
                  <td style="padding: 6px 0; font-family: monospace; font-weight: bold; font-size: 14px; color: #0f172a;">${params.loginId}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Temporary Password:</td>
                  <td style="padding: 6px 0; font-family: monospace; font-weight: bold; font-size: 14px; color: #e11d48; background-color: #fff1f2; padding: 2px 8px; border-radius: 6px;">${params.tempPassword}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Starter Bill Credits:</td>
                  <td style="padding: 6px 0; font-weight: bold; color: #16a34a;">25 Free LR Credits Allotted</td>
                </tr>
              </table>
            </div>

            <div style="background-color: #eff6ff; border-left: 4px solid #3b82f6; padding: 12px 16px; margin: 16px 0; border-radius: 4px;">
              <p style="margin: 0; font-size: 12px; color: #1e40af; line-height: 1.5;">
                <strong>⚠️ Security Directive:</strong> This temporary computer-generated password must be changed immediately upon your initial login for data privacy and security.
              </p>
            </div>

            <p style="font-size: 12px; color: #64748b; margin-bottom: 0;">
              Best regards,<br />
              <strong>${params.companyName} Dispatch Team</strong><br />
              Powered by ProofTrack Logistics Cloud
            </p>
          </div>
        </div>
      </div>
    `;

    let deliveryMethod: 'smtp' | 'simulated' = 'simulated';

    // Try real SMTP if configured
    const mailer = this.getTransporter();
    if (mailer) {
      try {
        await mailer.sendMail({
          from: ENV.SMTP_FROM,
          to: params.recipientEmail,
          subject,
          html: htmlContent,
        });
        deliveryMethod = 'smtp';
        console.log(`✅ [EMAIL SERVICE] Sent via Real SMTP to: ${params.recipientEmail}`);
      } catch (err: any) {
        console.warn(`⚠️ [EMAIL SERVICE] SMTP delivery failed (${err.message}). Falling back to simulation log.`);
      }
    } else {
      console.log(`=======================================================`);
      console.log(`📧 [EMAIL SERVICE] Welcome Email Dispatched (Simulated):`);
      console.log(`   To: ${params.recipientEmail}`);
      console.log(`   Subject: ${subject}`);
      console.log(`   Transporter: ${params.transporterName} (${params.companyName})`);
      console.log(`   Login ID: ${params.loginId} | Temp Password: ${params.tempPassword}`);
      console.log(`=======================================================`);
    }

    emailDispatchHistory.unshift({
      id: messageId,
      type: 'welcome',
      recipient: params.recipientEmail,
      subject,
      htmlContent,
      timestamp,
      deliveryStatus: deliveryMethod === 'smtp' ? 'Delivered via SMTP' : 'Dispatched (Simulated)',
      meta: { ...params },
    });

    await createActivityLog({
      type: 'Welcome Email Sent',
      description: `Welcome credentials email sent to ${params.recipientEmail} for ${params.transporterName} (${deliveryMethod})`,
      role: 'company_manager',
      meta: { messageId, recipient: params.recipientEmail, loginId: params.loginId, deliveryMethod },
    });

    return {
      success: true,
      messageId,
      recipient: params.recipientEmail,
      subject,
      timestamp,
      deliveryMethod,
      previewHtml: htmlContent,
    };
  }

  /**
   * Dispatches Password Reset Email when Company Manager resets transporter password
   */
  static async sendPasswordResetEmail(params: {
    recipientEmail: string;
    transporterName: string;
    loginId: string;
    tempPassword: string;
    companyName: string;
    resetBy: string;
  }): Promise<EmailResult> {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const messageId = `msg-reset-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const subject = `ProofTrack Security Alert: Password Reset for ${params.transporterName}`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; background-color: #f8fafc; padding: 24px; color: #1e293b;">
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden;">
          <div style="background-color: #0f172a; padding: 24px; text-align: center; color: #ffffff;">
            <h1 style="margin: 0; font-size: 20px; font-weight: bold;">ProofTrack Security Center</h1>
            <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">Password Reset Authorization</p>
          </div>
          <div style="padding: 24px;">
            <p>Dear <strong>${params.transporterName}</strong>,</p>
            <p>Your portal password has been reset by <strong>${params.resetBy}</strong> (${params.companyName}).</p>
            <div style="background-color: #f1f5f9; border-radius: 12px; padding: 18px; margin: 20px 0;">
              <p><strong>Login ID:</strong> <code>${params.loginId}</code></p>
              <p><strong>New Temporary Password:</strong> <code style="color: #e11d48; font-size: 16px;">${params.tempPassword}</code></p>
            </div>
            <p>Please log in and update your password immediately.</p>
          </div>
        </div>
      </div>
    `;

    let deliveryMethod: 'smtp' | 'simulated' = 'simulated';

    const mailer = this.getTransporter();
    if (mailer) {
      try {
        await mailer.sendMail({
          from: ENV.SMTP_FROM,
          to: params.recipientEmail,
          subject,
          html: htmlContent,
        });
        deliveryMethod = 'smtp';
      } catch (err: any) {
        console.warn(`⚠️ [EMAIL SERVICE] SMTP reset delivery failed (${err.message}).`);
      }
    }

    emailDispatchHistory.unshift({
      id: messageId,
      type: 'reset',
      recipient: params.recipientEmail,
      subject,
      htmlContent,
      timestamp,
      deliveryStatus: deliveryMethod === 'smtp' ? 'Delivered via SMTP' : 'Dispatched (Simulated)',
      meta: { ...params },
    });

    await createActivityLog({
      type: 'Password Reset Email Sent',
      description: `New temporary password emailed to ${params.recipientEmail} (${params.transporterName}) by ${params.resetBy}`,
      role: 'company_manager',
      meta: { messageId, recipient: params.recipientEmail, deliveryMethod },
    });

    return {
      success: true,
      messageId,
      recipient: params.recipientEmail,
      subject,
      timestamp,
      deliveryMethod,
      previewHtml: htmlContent,
    };
  }
}
