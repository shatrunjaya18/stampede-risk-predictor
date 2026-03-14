// routes/ai.js
import { Router } from 'express';
import {
  generateRiskAdvice,
  analyzeSimulation,
  optimizeLayout,
  generateAlert,
  generateIncidentReport,
} from '../ai/advisorService.js';

const router = Router();

// POST /api/ai/advice — AI risk explanation using Gemini (free)
router.post('/advice', async (req, res, next) => {
  try {
    const advice = await generateRiskAdvice(req.body);
    res.json({ success: true, advice });
  } catch (err) {
    if (err.message.includes('GEMINI_API_KEY')) {
      return res.status(503).json({
        error: err.message,
        fallback: true,
        advice: {
          summary: 'AI Advisor not configured. Rule-based and ML risk scores are still fully accurate above.',
          criticalFactors: [],
          immediateActions: ['Configure GEMINI_API_KEY in backend/.env for AI advice', 'Get free key at https://aistudio.google.com/app/apikey'],
          preventiveRecommendations: [],
          evacuationProtocol: '',
          alertLevel: req.body.level || 'MONITOR',
        },
      });
    }
    next(err);
  }
});

// POST /api/ai/optimize-layout — algorithmic layout optimizer (no AI key needed)
router.post('/optimize-layout', async (req, res, next) => {
  try {
    const result = await optimizeLayout(req.body);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

// POST /api/ai/generate-alert — multilingual alert (no AI key needed)
router.post('/generate-alert', async (req, res, next) => {
  try {
    const alert = await generateAlert(req.body);
    res.json({ success: true, alert });
  } catch (err) {
    next(err);
  }
});

// POST /api/ai/incident-report — AI-generated formal report using Gemini (free)
router.post('/incident-report', async (req, res, next) => {
  try {
    const report = await generateIncidentReport(req.body);
    res.json({ success: true, report });
  } catch (err) {
    if (err.message.includes('GEMINI_API_KEY')) {
      return res.status(503).json({ error: err.message });
    }
    next(err);
  }
});

export default router;
