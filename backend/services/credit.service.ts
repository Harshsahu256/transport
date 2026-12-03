import mongoose from 'mongoose';
import { TransporterModel } from '../models/Transporter';
import { CreditLogModel } from '../models/CreditLedger';
import { isDatePast } from '../utils/dates';

export class CreditService {
  /**
   * Deduct 1 LR Credit from Transporter inside a transaction
   */
  static async deductLRCredit(
    transporterId: string,
    lrNumber: string,
    session?: mongoose.ClientSession
  ): Promise<{ success: boolean; balanceAfter: number }> {
    const transporter = await TransporterModel.findOne({ id: transporterId }).session(session || null);
    if (!transporter) {
      throw new Error(`Transporter '${transporterId}' not found.`);
    }

    if (transporter.status === 'Suspended') {
      throw new Error(`Transporter is suspended. Credit deduction and LR creation blocked.`);
    }

    if (transporter.packageExpiry && isDatePast(transporter.packageExpiry)) {
      throw new Error(`Transporter billing package has expired on ${transporter.packageExpiry}. Please renew plan.`);
    }

    if (transporter.creditsRemaining <= 0) {
      throw new Error(`Insufficient Bill Credits (${transporter.creditsRemaining} remaining). Top-up required.`);
    }

    // Deduct credit
    transporter.creditsRemaining -= 1;
    transporter.packageCreditsUsed = (transporter.packageCreditsUsed || 0) + 1;
    await transporter.save({ session });

    // Record in ledger
    const creditLog = new CreditLogModel({
      id: `c-log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      transporterId: transporter.id,
      transporterName: transporter.name,
      lrNumber,
      type: 'Deduction',
      deducted: 1,
      refunded: 0,
      balanceAfter: transporter.creditsRemaining,
      description: `1 Credit consumed for LR generation #${lrNumber}`,
      date: new Date().toISOString().split('T')[0],
    });
    await creditLog.save({ session });

    return { success: true, balanceAfter: transporter.creditsRemaining };
  }

  /**
   * Refund 1 LR Credit to Transporter on cancellation before Picked Up
   */
  static async refundLRCredit(
    transporterId: string,
    lrNumber: string,
    reason: string = 'Shipment cancelled before dispatch',
    session?: mongoose.ClientSession
  ): Promise<{ success: boolean; balanceAfter: number }> {
    const transporter = await TransporterModel.findOne({ id: transporterId }).session(session || null);
    if (!transporter) {
      throw new Error(`Transporter '${transporterId}' not found.`);
    }

    transporter.creditsRemaining += 1;
    if (transporter.packageCreditsUsed && transporter.packageCreditsUsed > 0) {
      transporter.packageCreditsUsed -= 1;
    }
    await transporter.save({ session });

    const creditLog = new CreditLogModel({
      id: `c-refund-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      transporterId: transporter.id,
      transporterName: transporter.name,
      lrNumber,
      type: 'Refund',
      deducted: 0,
      refunded: 1,
      balanceAfter: transporter.creditsRemaining,
      description: `1 Credit refunded for cancelled LR #${lrNumber}. Reason: ${reason}`,
      date: new Date().toISOString().split('T')[0],
    });
    await creditLog.save({ session });

    return { success: true, balanceAfter: transporter.creditsRemaining };
  }

  /**
   * Add purchased credits
   */
  static async addPackageCredits(
    transporterId: string,
    credits: number,
    validityDays: number,
    packageName: string,
    amount: number
  ): Promise<{ success: boolean; balanceAfter: number; newExpiry: string }> {
    const transporter = await TransporterModel.findOne({ id: transporterId });
    if (!transporter) {
      throw new Error(`Transporter '${transporterId}' not found.`);
    }

    const now = new Date();
    const expiryDate = new Date();
    expiryDate.setDate(now.getDate() + validityDays);
    const newExpiryStr = expiryDate.toISOString().split('T')[0];

    transporter.creditsRemaining += credits;
    transporter.packageCreditsTotal = (transporter.packageCreditsTotal || 0) + credits;
    transporter.packageExpiry = newExpiryStr;
    await transporter.save();

    const creditLog = new CreditLogModel({
      id: `c-pkg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      transporterId: transporter.id,
      transporterName: transporter.name,
      lrNumber: 'PACKAGE_PURCHASE',
      type: 'Purchase',
      deducted: 0,
      refunded: credits,
      balanceAfter: transporter.creditsRemaining,
      description: `Purchased '${packageName}' (${credits} Credits, Valid ${validityDays} days, ₹${amount})`,
      date: now.toISOString().split('T')[0],
    });
    await creditLog.save();

    return { success: true, balanceAfter: transporter.creditsRemaining, newExpiry: newExpiryStr };
  }
}
