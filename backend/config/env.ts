import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config(); // fallback to current dir .env

const defaultBaseUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');

export const ENV = {
  PORT: parseInt(process.env.PORT || '3000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI:
    process.env.MONGODB_URI ||
    'mongodb+srv://tiktokforsellno1_db_user:yfxUa1X6wzYMeR6h@cluster0.eusqcfd.mongodb.net/logistics_saas?retryWrites=true&w=majority&appName=Cluster0',
  JWT_SECRET: process.env.JWT_SECRET || 'koi_lamba_random_secret_yahan_super_secure_32_chars',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  FRONTEND_URL: (process.env.FRONTEND_URL || defaultBaseUrl).replace(/\/$/, ''),
  BACKEND_URL: (process.env.BACKEND_URL || defaultBaseUrl).replace(/\/$/, ''),
  CLIENT_URL: (process.env.CLIENT_URL || process.env.FRONTEND_URL || defaultBaseUrl).replace(/\/$/, ''),
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',
  MAX_FILE_SIZE_MB: parseInt(process.env.MAX_FILE_SIZE_MB || '5', 10),
  PHONEPE_ENV: (process.env.PHONEPE_ENV || 'SANDBOX').toUpperCase() === 'PRODUCTION' ? 'PRODUCTION' : 'SANDBOX',
  PHONEPE_CLIENT_ID: process.env.PHONEPE_CLIENT_ID || '',
  PHONEPE_CLIENT_SECRET: process.env.PHONEPE_CLIENT_SECRET || '',
  PHONEPE_CLIENT_VERSION: process.env.PHONEPE_CLIENT_VERSION || '1',
  PHONEPE_WEBHOOK_USERNAME: process.env.PHONEPE_WEBHOOK_USERNAME || '',
  PHONEPE_WEBHOOK_PASSWORD: process.env.PHONEPE_WEBHOOK_PASSWORD || '',
  SMTP_HOST: process.env.SMTP_HOST || 'smtp.gmail.com',
  SMTP_PORT: parseInt(process.env.SMTP_PORT || '587', 10),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || '"ProofTrack Logistics Cloud" <no-reply@prooftrack.in>',
};
