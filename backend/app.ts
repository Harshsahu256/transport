import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

import { ENV } from './config/env';
import { errorHandler } from './middleware/errorHandler';

// Route imports
import authRoutes from './routes/auth.routes';
import superAdminRoutes from './routes/superAdmin.routes';
import companyRoutes from './routes/company.routes';
import transporterRoutes from './routes/transporter.routes';
import paymentRoutes from './routes/payment.routes';
import stateRoutes from './routes/state.routes';
import docsRoutes from './routes/docs.routes';
import tallyRoutes from './routes/tally.routes';
import { ReportService } from './services/report.service';
import { authenticateJWT } from './middleware/auth';
import { sendSuccess } from './utils/apiResponse';
import { broadcastStateChange } from './utils/realtime';

const app: Application = express();

// Trust first reverse proxy hop (Cloud Run / load balancer) for accurate client IP & rate limiting
app.set('trust proxy', 1);

// Security Middlewares (configured to allow Vite iframe, assets & PhonePe PayPage checkout)
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    crossOriginResourcePolicy: false,
    contentSecurityPolicy: false,
    frameguard: false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

const allowedOrigins = [
  ENV.FRONTEND_URL,
  ENV.BACKEND_URL,
  ENV.CLIENT_URL,
  'http://localhost:3000',
  'http://localhost:5173',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        origin.includes('phonepe.com') ||
        origin.includes('localhost') ||
        origin.includes('.run.app')
      ) {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    credentials: true,
  })
);

// Extract client IP safely from standardized Forwarded header or Express req.ip
const getClientIp = (req: Request): string => {
  const forwarded = req.headers.forwarded;
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    const match = forwarded.match(/for=(?:"?\[?([^;,\s"\]]+)\]?(?::\d+)?"?)/i);
    if (match?.[1]) {
      return ipKeyGenerator(match[1]);
    }
  }
  return ipKeyGenerator(req.ip || req.socket?.remoteAddress || '127.0.0.1');
};

// Rate Limiting for Login
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  keyGenerator: getClientIp,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/auth/login', loginLimiter);

// CRITICAL: Register raw body parser for PhonePe Webhook BEFORE express.json()
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// Standard Body Parsing
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Real-Time Broadcast Middleware: notifies all connected web panels whenever any API mutates MongoDB
app.use('/api', (req: Request, res: Response, next) => {
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  const skipPaths = ['/api/auth/login', '/api/transporter/auth/login', '/api/payments/create-order', '/api/payments/sdk-order'];
  if (isMutation && !skipPaths.some((p) => req.originalUrl.startsWith(p))) {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        broadcastStateChange(req.originalUrl, req.method);
      }
    });
  }
  next();
});

// Static file uploads directory
const uploadsPath = path.resolve(process.cwd(), ENV.UPLOAD_DIR);
app.use('/uploads', express.static(uploadsPath));

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'OK',
    service: 'ProofTrack Multi-Tenant Logistics API (MongoDB Atlas Connected)',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/docs', docsRoutes);
app.use('/api/state', stateRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/saas', superAdminRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/transporter', transporterRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/tally', tallyRoutes);

// Generic report endpoint
app.get('/api/reports/:reportType', authenticateJWT, async (req: Request, res: Response) => {
  const { reportType } = req.params;
  const filters = {
    ...req.query,
    transporterId: req.user?.role === 'transporter_partner' ? req.user.transporterId : (req.query.transporterId as string),
    companyId: req.user?.role === 'company_manager' ? req.user.companyId : (req.query.companyId as string),
  };
  const result = await ReportService.generateReport(reportType, filters);
  sendSuccess(res, result);
});

// Generic report export endpoint
app.post('/api/reports/:reportType/export', authenticateJWT, async (req: Request, res: Response) => {
  const { reportType } = req.params;
  const { format } = req.body;
  const filters = {
    ...req.body.filters,
    transporterId: req.user?.role === 'transporter_partner' ? req.user.transporterId : req.body.filters?.transporterId,
    companyId: req.user?.role === 'company_manager' ? req.user.companyId : req.body.filters?.companyId,
  };
  const result = await ReportService.generateReport(reportType, filters);

  if (format === 'csv' || format === 'excel') {
    const csvContent = ReportService.convertToCSV(result.data);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${reportType}-export.csv"`);
    res.status(200).send(csvContent);
    return;
  }

  sendSuccess(res, { reportType, format, totalRecords: result.data.length }, 'Export generated.');
});

// 404 Route Handler ONLY for /api/* routes so frontend SPA routes pass through to Vite
app.use('/api/*', (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `API route '${req.originalUrl}' [${req.method}] not found.`,
  });
});

// Global Error Handler
app.use(errorHandler);

export const expressApp = app;
export default app;
