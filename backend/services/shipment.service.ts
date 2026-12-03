import { ShipmentModel, IShipment } from '../models/Shipment';
import { VehicleModel } from '../models/Vehicle';
import { DriverModel } from '../models/Driver';
import { ShipmentStatusType } from '../constants';
import { CreditService } from './credit.service';
import { createNotification, createActivityLog } from './notification.service';
import { isDatePast } from '../utils/dates';

export class ShipmentService {
  /**
   * Validate fleet availability and legal documents before assigning
   */
  static async validateFleetAssignment(
    vehicleId?: string,
    driverId?: string,
    cargoWeightMt?: number
  ): Promise<{ vehicle?: any; driver?: any }> {
    let vehicle = null;
    let driver = null;

    if (vehicleId) {
      vehicle = await VehicleModel.findOne({ id: vehicleId });
      if (!vehicle) throw new Error('Selected vehicle not found.');
      if (vehicle.status === 'Deactivated' || vehicle.status === 'Maintenance') {
        throw new Error(`Vehicle ${vehicle.regNumber} is not active (Status: ${vehicle.status}).`);
      }
      if (vehicle.status === 'On Trip') {
        throw new Error(`Vehicle ${vehicle.regNumber} is already On Trip.`);
      }
      if (isDatePast(vehicle.fitnessExpiry)) {
        throw new Error(`Vehicle ${vehicle.regNumber} fitness certificate expired on ${vehicle.fitnessExpiry}. Assignment rejected.`);
      }
      if (cargoWeightMt && vehicle.capacityMt < cargoWeightMt) {
        throw new Error(`Cargo weight (${cargoWeightMt} MT) exceeds vehicle capacity (${vehicle.capacityMt} MT).`);
      }
    }

    if (driverId) {
      driver = await DriverModel.findOne({ id: driverId });
      if (!driver) throw new Error('Selected driver not found.');
      if (driver.status === 'Deactivated' || driver.status === 'Off Duty') {
        throw new Error(`Driver ${driver.name} is not on active duty.`);
      }
      if (driver.status === 'On Trip') {
        throw new Error(`Driver ${driver.name} is already assigned to an ongoing trip.`);
      }
      if (isDatePast(driver.dlExpiry)) {
        throw new Error(`Driver ${driver.name}'s Driving License expired on ${driver.dlExpiry}. Assignment rejected.`);
      }
    }

    return { vehicle, driver };
  }

  /**
   * Transition shipment status with strict workflow rules
   */
  static async updateStatus(
    shipmentId: string,
    newStatus: ShipmentStatusType,
    updatedBy: string,
    role: string,
    meta?: { cancelReason?: string; podUrl?: string }
  ): Promise<IShipment> {
    const shipment = await ShipmentModel.findOne({ id: shipmentId });
    if (!shipment) throw new Error(`Shipment with id '${shipmentId}' not found.`);

    const currentStatus = shipment.status;

    // Disallow transitions on already Delivered or Cancelled
    if (currentStatus === 'Delivered') {
      throw new Error(`Shipment #${shipment.lrNumber} is already Delivered. Status cannot be modified.`);
    }
    if (currentStatus === 'Cancelled') {
      throw new Error(`Shipment #${shipment.lrNumber} is Cancelled and cannot be reopened.`);
    }

    // Cancellation check
    if (newStatus === 'Cancelled') {
      if (currentStatus === 'Picked Up' || currentStatus === 'In Transit' || currentStatus === 'Out for Delivery') {
        throw new Error(`Cannot cancel shipment #${shipment.lrNumber} once goods are Picked Up or In Transit.`);
      }

      // Refund 1 credit to transporter
      await CreditService.refundLRCredit(
        shipment.transporterId,
        shipment.lrNumber,
        meta?.cancelReason || 'Shipment cancelled before dispatch'
      );

      // Release fleet if assigned
      if (shipment.assignedVehicleId) {
        await VehicleModel.updateOne({ id: shipment.assignedVehicleId }, { status: 'Available', currentTripLr: '' });
      }
      if (shipment.assignedDriverId) {
        await DriverModel.updateOne({ id: shipment.assignedDriverId }, { status: 'Available' });
      }

      shipment.status = 'Cancelled';
      shipment.cancelReason = meta?.cancelReason || 'Cancelled by manager';
    } else {
      // Allowed sequence verification (flexible for Android & Web dispatch workflows)
      const ALLOWED_TRANSITIONS: Record<string, string[]> = {
        'Created': ['Allocated', 'Allocated to Transporter', 'Truck & Driver Assigned', 'Picked Up', 'In Transit', 'Cancelled'],
        'Allocated': ['Truck & Driver Assigned', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled'],
        'Allocated to Transporter': ['Allocated', 'Truck & Driver Assigned', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled'],
        'Truck & Driver Assigned': ['Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled'],
        'Picked Up': ['In Transit', 'Out for Delivery', 'Delivered'],
        'In Transit': ['Out for Delivery', 'Delivered'],
        'Out for Delivery': ['Delivered'],
      };

      const allowedNext = ALLOWED_TRANSITIONS[currentStatus] || [];
      if (!allowedNext.includes(newStatus)) {
        throw new Error(`Invalid status transition from '${currentStatus}' to '${newStatus}'. Allowed: [${allowedNext.join(', ')}]`);
      }

      // If Delivered, require OTP verification
      if (newStatus === 'Delivered') {
        if (shipment.otpStatus !== 'Verified') {
          throw new Error(`Delivery cannot be completed without OTP verification.`);
        }
        // Free vehicle and driver
        if (shipment.assignedVehicleId) {
          await VehicleModel.updateOne({ id: shipment.assignedVehicleId }, { status: 'Available', currentTripLr: '' });
        }
        if (shipment.assignedDriverId) {
          await DriverModel.updateOne({ id: shipment.assignedDriverId }, { status: 'Available' });
        }
      }

      // If Picked Up, mark vehicle and driver On Trip
      if (newStatus === 'Picked Up') {
        if (shipment.assignedVehicleId) {
          await VehicleModel.updateOne({ id: shipment.assignedVehicleId }, { status: 'On Trip', currentTripLr: shipment.lrNumber });
        }
        if (shipment.assignedDriverId) {
          await DriverModel.updateOne({ id: shipment.assignedDriverId }, { status: 'On Trip' });
        }
      }

      shipment.status = newStatus;
      if (meta?.podUrl) {
        shipment.podUrl = meta.podUrl;
      }
    }

    // Append to statusHistory
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    shipment.statusHistory.push({
      status: newStatus,
      timestamp,
      updatedBy,
      role,
    });

    await shipment.save();

    // Log Activity & Notification
    await createActivityLog({
      type: 'Shipment Updated',
      description: `Shipment #${shipment.lrNumber} status changed from ${currentStatus} to ${newStatus}`,
      role,
      amount: shipment.freightAmount,
    });

    await createNotification({
      title: `Shipment #${shipment.lrNumber} Status: ${newStatus}`,
      message: `Shipment route ${shipment.origin} -> ${shipment.destination} is now ${newStatus}.`,
      type: newStatus === 'Delivered' ? 'delivery' : 'shipment',
      transporterId: shipment.transporterId,
      companyId: shipment.companyId,
    });

    return shipment;
  }
}
