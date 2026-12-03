import bcrypt from 'bcryptjs';
import { IShipment } from '../models/Shipment';
import { OTP_CONFIG } from '../constants';
import { addDays } from '../utils/dates';

export class OtpService {
  /**
   * Generates a 4-digit numeric OTP, returns plain OTP for SMS/Driver (transient) and hashed OTP for DB.
   */
  static async generateOtp(): Promise<{ plainOtp: string; hashedOtp: string; expiresAt: Date }> {
    const plainOtp = String(Math.floor(1000 + Math.random() * 9000));
    const hashedOtp = await bcrypt.hash(plainOtp, 10);
    const expiresAt = addDays(new Date(), 7);

    return { plainOtp, hashedOtp, expiresAt };
  }

  /**
   * Verifies delivery OTP with 3-retry locking guard
   */
  static async verifyOtp(
    shipment: IShipment,
    inputOtp: string
  ): Promise<{ valid: boolean; message: string; isLocked?: boolean }> {
    if (shipment.isOtpLocked) {
      return {
        valid: false,
        isLocked: true,
        message: 'Delivery OTP verification is locked due to 3 consecutive failed attempts. Contact dispatch manager.',
      };
    }

    if (shipment.otpStatus === 'Verified') {
      return { valid: true, message: 'OTP already verified successfully.' };
    }

    if (!shipment.deliveryOtpHash && !shipment.deliveryOtp) {
      return { valid: false, message: 'No active OTP found for this shipment.' };
    }

    const cleanInput = String(inputOtp || '').trim();
    let isMatch = false;
    if (shipment.deliveryOtpHash) {
      isMatch = await bcrypt.compare(cleanInput, shipment.deliveryOtpHash);
    }
    if (!isMatch && shipment.deliveryOtp) {
      isMatch = String(shipment.deliveryOtp).trim() === cleanInput;
    }

    if (isMatch) {
      shipment.otpStatus = 'Verified';
      shipment.otpVerifiedAt = new Date().toISOString().replace('T', ' ').substring(0, 19);
      shipment.otpRetries = 0;
      await shipment.save();
      return { valid: true, message: 'OTP verified successfully.' };
    } else {
      shipment.otpRetries = (shipment.otpRetries || 0) + 1;
      if (shipment.otpRetries >= OTP_CONFIG.MAX_RETRIES) {
        shipment.isOtpLocked = true;
      }
      await shipment.save();

      const remaining = OTP_CONFIG.MAX_RETRIES - shipment.otpRetries;
      if (shipment.isOtpLocked) {
        return {
          valid: false,
          isLocked: true,
          message: 'Incorrect OTP. Maximum 3 attempts exceeded. OTP is now locked.',
        };
      }
      return {
        valid: false,
        message: `Incorrect OTP. ${remaining} attempt(s) remaining before lock.`,
      };
    }
  }
}
