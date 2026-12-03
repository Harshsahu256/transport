export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  COMPANY_ADMIN: 'company_manager',
  TRANSPORTER: 'transporter_partner',
} as const;

export type AppRole = typeof ROLES[keyof typeof ROLES];

export const SHIPMENT_STATUSES = [
  'Created',
  'Allocated',
  'Allocated to Transporter',
  'Truck & Driver Assigned',
  'Picked Up',
  'In Transit',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
] as const;

export type ShipmentStatusType = typeof SHIPMENT_STATUSES[number];

export const TICKET_CATEGORIES = [
  'Missing Item',
  'Damaged Goods',
  'Quantity Discrepancy',
  'Seal Tampered',
  'Route Delay',
  'Other',
] as const;

export type TicketCategoryType = typeof TICKET_CATEGORIES[number];

export const TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'] as const;
export type TicketPriorityType = typeof TICKET_PRIORITIES[number];

export const TICKET_STATUSES = [
  'Open',
  'In Investigation',
  'Escalated to Company',
  'Resolved',
  'Closed',
] as const;

export type TicketStatusType = typeof TICKET_STATUSES[number];

export const VEHICLE_STATUSES = ['Available', 'On Trip', 'Maintenance', 'Inactive', 'Deactivated'] as const;
export type VehicleStatusType = typeof VEHICLE_STATUSES[number];

export const DRIVER_STATUSES = ['Available', 'On Trip', 'Off Duty', 'Inactive', 'Deactivated'] as const;
export type DriverStatusType = typeof DRIVER_STATUSES[number];

export const TRUCK_TYPES = [
  '32ft Multi-Axle',
  '20ft Container',
  'Open Trailer',
  'Light Commercial',
  '24ft Taurus',
] as const;

export const CARGO_TYPES = [
  'FMCG',
  'Electronics',
  'Machinery',
  'Industrial Machinery',
  'Textile',
  'Textiles',
  'Auto Parts',
  'Pharma',
  'Pharmaceuticals',
  'Chemicals',
  'Steel & Metals',
  'Other',
] as const;

export const ERP_STATUSES = ['SAP S/4HANA', 'Tally Prime', 'Custom API', 'None', 'Connected'] as const;

export const UPLOAD_CONFIG = {
  MAX_FILE_SIZE_BYTES: 5 * 1024 * 1024, // 5 MB
  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.pdf'],
  ALLOWED_MIME_TYPES: ['image/jpeg', 'image/png', 'application/pdf'],
};

export const OTP_CONFIG = {
  LENGTH: 4,
  EXPIRY_MINUTES: 10,
  MAX_RETRIES: 3,
};
