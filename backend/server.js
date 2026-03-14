import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { rateLimit } from 'express-rate-limit';

import riskRoutes from './routes/risk.js';
import mlRoutes from './routes/ml.js';
import aiRoutes from './routes/ai.js';
import visionRoutes from './routes/vision.js';
import simulationRoutes from './routes/simulation.js';
import alertRoutes from './routes/alerts.js';
import crowdManagerRoutes from './routes/crowdmanager.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting for AI endpoints
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: 'Too many AI requests. Please wait a moment.' },
});

// ── Routes ────────────────────────────────────────────────────
app.use('/api/risk',       riskRoutes);
app.use('/api/ml',         mlRoutes);
app.use('/api/ai',         aiLimiter, aiRoutes);
app.use('/api/vision',     visionRoutes);
app.use('/api/simulation', simulationRoutes);
app.use('/api/alerts',     alertRoutes);
app.use('/api/crowd-manager', aiLimiter, crowdManagerRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '2.0.0' });
});

// ── Error Handler ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

app.listen(PORT, () => {
  console.log(`\n🚨 Stampede Risk Platform API`);
  console.log(`   Running on http://localhost:${PORT}`);
  console.log(`   ENV: ${process.env.NODE_ENV || 'development'}\n`);
});
