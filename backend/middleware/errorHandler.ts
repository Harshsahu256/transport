import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/apiResponse';

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('🚨 Uncaught Application Error:', err);

  // Mongoose duplicate key error (code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    const value = err.keyValue ? err.keyValue[field] : '';
    sendError(
      res,
      `A record with this ${field} ('${value}') already exists in the system.`,
      409
    );
    return;
  }

  // Multer errors (file too large, unexpected field)
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      sendError(res, 'File size exceeds maximum allowed limit (5 MB).', 400);
      return;
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      sendError(res, 'Maximum 5 files can be uploaded per ticket.', 400);
      return;
    }
    sendError(res, `Upload error: ${err.message}`, 400);
    return;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    sendError(res, 'Invalid authentication token signature.', 401);
    return;
  }

  // Business logic errors with custom status
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error occurred.';

  sendError(res, message, statusCode, process.env.NODE_ENV === 'development' ? err.stack : undefined);
};
