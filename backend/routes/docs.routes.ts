import { Router, Request, Response } from 'express';

const router = Router();

/**
 * GET /api/docs/android
 * Complete machine-readable REST API specification for the Android Transporter App Developer
 */
router.get('/android', (req: Request, res: Response) => {
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = req.get('host') || 'localhost:3000';
  const baseUrl = `${proto}://${host}`;

  res.json({
    service: 'ProofTrack Transporter Mobile App API (Android)',
    version: '2.0.0',
    baseUrl,
    authentication: {
      type: 'Bearer JWT',
      header: 'Authorization: Bearer <token>',
      note: 'Obtain token from POST /api/transporter/auth/login or POST /api/transporter/auth/signup',
    },
    testCredentials: {
      transporter: {
        loginId: '9826012345',
        password: 'Password123',
        uniqueId: 'TRN-2026-1001',
      },
    },
    endpoints: {
      auth: [
        {
          method: 'POST',
          path: '/api/transporter/auth/signup',
          authRequired: false,
          description: 'Register a new Transporter account and generate Unique ID (TRN-2026-XXXX)',
          body: {
            transportName: 'Shree Ganesh Roadlines',
            ownerName: 'Vikram Patel',
            phone: '9826055443',
            gstin: '23AABCG1234K1Z5',
            address: 'Transport Nagar, Indore',
            pincode: '452001',
            password: 'Password123',
          },
        },
        {
          method: 'POST',
          path: '/api/transporter/auth/login',
          authRequired: false,
          description: 'Login with mobile number, loginId, or Unique ID & password',
          body: {
            loginId: '9826012345',
            password: 'Password123',
          },
        },
      ],
      dashboardAndConsignments: [
        {
          method: 'GET',
          path: '/api/transporter/dashboard',
          authRequired: true,
          description: 'Fetch transporter profile, summary KPIs, and latest consignments',
        },
        {
          method: 'GET',
          path: '/api/transporter/shipments?status=All',
          authRequired: true,
          description: 'List all assigned consignments (filter optional: Allocated to Transporter, Allocated, In Transit, Delivered)',
        },
        {
          method: 'GET',
          path: '/api/transporter/shipments/:id',
          authRequired: true,
          description: 'Get single LR consignment details',
        },
        {
          method: 'POST',
          path: '/api/transporter/shipments/:id/assign-fleet',
          authRequired: true,
          description: 'Assign Truck & Driver to an allocated LR consignment',
          body: {
            vehicleId: 'veh-1',
            driverId: 'drv-1',
          },
        },
        {
          method: 'PATCH',
          path: '/api/transporter/shipments/:id/status',
          authRequired: true,
          description: 'Update trip status (Picked Up, In Transit, Out for Delivery)',
          body: {
            status: 'In Transit',
          },
        },
        {
          method: 'POST',
          path: '/api/transporter/shipments/:id/complete-delivery',
          authRequired: true,
          description: 'Verify 4-digit delivery OTP and mark shipment Delivered (auto-adds to Tax Invoice)',
          body: {
            otp: '4829',
          },
        },
        {
          method: 'POST',
          path: '/api/transporter/shipments/:id/upload-pod',
          authRequired: true,
          description: 'Upload Proof of Delivery (multipart/form-data field name: "pod" OR JSON { podUrl })',
        },
      ],
      taxInvoice: [
        {
          method: 'GET',
          path: '/api/transporter/invoices',
          authRequired: true,
          description: 'Fetch all Delivered consignments formatted for Transport Tax Invoice (optional ?companyId=comp-1)',
        },
      ],
      companyConnections: [
        {
          method: 'GET',
          path: '/api/transporter/companies',
          authRequired: true,
          description: 'Fetch pending company connection requests and connected companies',
        },
        {
          method: 'POST',
          path: '/api/transporter/companies/:id/respond',
          authRequired: true,
          description: 'Accept or reject a company connection request',
          body: {
            action: 'accept',
          },
        },
      ],
      fleetManagement: [
        { method: 'GET', path: '/api/transporter/vehicles', authRequired: true },
        {
          method: 'POST',
          path: '/api/transporter/vehicles',
          authRequired: true,
          body: {
            regNumber: 'MP-09-XY-1234',
            truckType: '32ft Multi-Axle',
            capacityMt: 18,
            fitnessExpiry: '2028-12-31',
          },
        },
        { method: 'PUT', path: '/api/transporter/vehicles/:id', authRequired: true },
        { method: 'PATCH', path: '/api/transporter/vehicles/:id/deactivate', authRequired: true },
        { method: 'PATCH', path: '/api/transporter/vehicles/:id/reactivate', authRequired: true },
        { method: 'GET', path: '/api/transporter/drivers', authRequired: true },
        {
          method: 'POST',
          path: '/api/transporter/drivers',
          authRequired: true,
          body: {
            name: 'Suresh Verma',
            phone: '9826112233',
            dlNumber: 'DL-MP09-2019-55412',
            dlExpiry: '2029-12-31',
            experienceYears: 6,
          },
        },
        { method: 'PUT', path: '/api/transporter/drivers/:id', authRequired: true },
        {
          method: 'POST',
          path: '/api/transporter/drivers/:id/assign-vehicle',
          authRequired: true,
          body: { vehicleReg: 'MP-09-HH-4521' },
        },
        { method: 'DELETE', path: '/api/transporter/drivers/:id/assign-vehicle', authRequired: true },
        { method: 'PATCH', path: '/api/transporter/drivers/:id/deactivate', authRequired: true },
        { method: 'PATCH', path: '/api/transporter/drivers/:id/reactivate', authRequired: true },
      ],
      walletAndPhonePe: [
        { method: 'GET', path: '/api/transporter/packages', authRequired: true },
        { method: 'GET', path: '/api/transporter/wallet', authRequired: true },
        {
          method: 'POST',
          path: '/api/transporter/payments/create-order',
          authRequired: true,
          description: 'Step 1 (PhonePe V2 Android SDK): Create PhonePe SDK Order & get orderId + token',
          body: { packageId: 'pkg-1' },
        },
        {
          method: 'POST',
          path: '/api/transporter/payments/verify',
          authRequired: true,
          description: 'Step 2 (PhonePe V2 Android SDK): Verify live PhonePe Order Status & credit LR Wallet',
          body: {
            merchantOrderId: 'PT_SDK_xxx',
          },
        },
      ],
      notificationsAndProfile: [
        { method: 'GET', path: '/api/transporter/notifications', authRequired: true },
        { method: 'PATCH', path: '/api/transporter/notifications/:id/read', authRequired: true },
        { method: 'PATCH', path: '/api/transporter/notifications/read-all', authRequired: true },
        { method: 'GET', path: '/api/transporter/profile', authRequired: true },
        {
          method: 'PUT',
          path: '/api/transporter/profile',
          authRequired: true,
          body: {
            contactPerson: 'Rameshwar Patel',
            phone: '9826012345',
            address: 'Transport Nagar, Indore (M.P.)',
          },
        },
        {
          method: 'POST',
          path: '/api/transporter/profile/change-password',
          authRequired: true,
          body: {
            currentPassword: 'Password123',
            newPassword: 'NewPassword@123',
          },
        },
      ],
    },
  });
});

export default router;
