export const TICKET_CATEGORIES = [
  'Damaged Goods',
  'Missing Item',
  'Quantity Discrepancy',
  'Other',
] as const;

export type TicketCategory = typeof TICKET_CATEGORIES[number];

export const TICKET_PRIORITIES = [
  'Low',
  'Medium',
  'High',
  'Critical',
] as const;

export type TicketPriority = typeof TICKET_PRIORITIES[number];

export const TICKET_STATUSES = [
  'Open',
  'In Investigation',
  'Escalated to Company',
  'Resolved',
  'Closed',
] as const;

export type TicketStatus = typeof TICKET_STATUSES[number];

export const TICKET_UPLOAD_CONFIG = {
  MAX_FILES: 5,
  MAX_FILE_SIZE_BYTES: 5 * 1024 * 1024, // 5 MB
  MAX_FILE_SIZE_MB: 5,
  ALLOWED_EXTENSIONS: ['jpg', 'jpeg', 'png', 'pdf'],
  ALLOWED_MIME_TYPES: ['image/jpeg', 'image/png', 'application/pdf'],
} as const;

export const TICKET_VALIDATION_RULES = {
  DESCRIPTION_MIN_CHARS: 20,
  RESOLUTION_NOTES_MIN_CHARS: 10,
  ESCALATION_REASON_MIN_CHARS: 10,
  REMARK_MAX_CHARS: 500,
} as const;
