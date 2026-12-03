import app from './app';
import { connectDB } from './config/db';
import { ENV } from './config/env';
import { initExpiryJobs } from './jobs/expiryAlerts';

const startServer = async () => {
  try {
    // 1. Connect MongoDB
    await connectDB();

    // 2. Initialize scheduled cron background jobs
    initExpiryJobs();

    // 3. Start Express server
    const server = app.listen(ENV.PORT, () => {
      console.log(`=======================================================`);
      console.log(`🚀 Multi-Tenant Logistics SaaS API running on Port ${ENV.PORT}`);
      console.log(`📡 Environment: ${ENV.NODE_ENV}`);
      console.log(`🔗 Health Check: http://localhost:${ENV.PORT}/api/health`);
      console.log(`=======================================================`);
    });

    // Graceful shutdown handling
    const shutdown = () => {
      console.log('🛑 Gracefully shutting down HTTP server...');
      server.close(() => {
        console.log('🏁 Server closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (error) {
    console.error('❌ Fatal error during server boot:', error);
    process.exit(1);
  }
};

startServer();
