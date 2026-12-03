import cron from 'node-cron';
import { TransporterModel } from '../models/Transporter';
import { VehicleModel } from '../models/Vehicle';
import { DriverModel } from '../models/Driver';
import { createNotification } from '../services/notification.service';
import { isDateWithinDays } from '../utils/dates';

/**
 * Initializes daily midnight cron jobs to check expiry warnings:
 * 1. Transporter SaaS package expiry (7, 3, 1 day warnings)
 * 2. Vehicle Fitness certificate expiry (within 30 days)
 * 3. Driver Driving License expiry (within 30 days)
 */
export const initExpiryJobs = (): void => {
  // Run daily at midnight: 0 0 * * *
  cron.schedule('0 0 * * *', async () => {
    console.log('⏰ Running daily midnight expiry audit job...');

    try {
      // 1. Transporter Package Expiry Alerts
      const transporters = await TransporterModel.find({ status: 'Active' });
      const now = new Date();

      for (const t of transporters) {
        if (!t.packageExpiry) continue;
        const expiryDate = new Date(t.packageExpiry);
        const daysLeft = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        if (daysLeft === 7 || daysLeft === 3 || daysLeft === 1) {
          await createNotification({
            title: `SaaS Package Expiring in ${daysLeft} Day(s)`,
            message: `Your ProofTrack subscription package expires on ${t.packageExpiry}. Renew now to avoid dispatch disruption.`,
            type: 'package',
            transporterId: t.id,
            companyId: t.companyId,
          });
        }
      }

      // 2. Vehicle Fitness Expiry Alerts (within 30 days)
      const vehicles = await VehicleModel.find({ status: { $ne: 'Deactivated' } });
      for (const v of vehicles) {
        if (isDateWithinDays(v.fitnessExpiry, 30)) {
          await createNotification({
            title: `Vehicle Fitness Certificate Warning: ${v.regNumber}`,
            message: `Vehicle ${v.regNumber} fitness expires on ${v.fitnessExpiry}. Renew to maintain dispatch compliance.`,
            type: 'fleet',
            transporterId: v.transporterId,
          });
        }
      }

      // 3. Driver DL Expiry Alerts (within 30 days)
      const drivers = await DriverModel.find({ status: { $ne: 'Deactivated' } });
      for (const d of drivers) {
        if (isDateWithinDays(d.dlExpiry, 30)) {
          await createNotification({
            title: `Driver License Expiring Soon: ${d.name}`,
            message: `Commercial Driving License for ${d.name} (${d.dlNumber}) expires on ${d.dlExpiry}.`,
            type: 'fleet',
            transporterId: d.transporterId,
          });
        }
      }

      console.log('✅ Daily expiry audit completed successfully.');
    } catch (error) {
      console.error('❌ Error executing expiry audit cron:', error);
    }
  });

  console.log('🚀 Daily expiry audit cron job registered (0 0 * * *).');
};
