import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { expressApp } from './backend/app';
import { connectDB } from './backend/config/db';
import { initExpiryJobs } from './backend/jobs/expiryAlerts';
import { CompanyModel } from './backend/models/Company';
import { seedDatabase } from './backend/scripts/seed';

const PORT = 3000;

async function startFullStackServer() {
  try {
    // 1. Connect to MongoDB Atlas
    await connectDB();

    // 2. Auto-seed MongoDB Atlas only if database has no companies
    const count = await CompanyModel.countDocuments();
    if (count === 0) {
      console.log('🌱 Seeding initial baseline data in MongoDB...');
      await seedDatabase(false);
    }

    // 3. Initialize scheduled cron jobs
    initExpiryJobs();
  } catch (dbErr) {
    console.error('⚠️ MongoDB initialization warning:', dbErr);
  }

  // 4. Mount Vite middleware (dev) or static dist (production)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    expressApp.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    expressApp.use(express.static(distPath));
    expressApp.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  expressApp.listen(PORT, '0.0.0.0', () => {
    console.log(`=======================================================`);
    console.log(`🚀 ProofTrack Full-Stack Server (Frontend + MongoDB API)`);
    console.log(`🌐 Listening on http://0.0.0.0:${PORT}`);
    console.log(`🔗 API Health: http://localhost:${PORT}/api/health`);
    console.log(`🔗 MongoDB State: http://localhost:${PORT}/api/state`);
    console.log(`=======================================================`);
  });
}

startFullStackServer();
