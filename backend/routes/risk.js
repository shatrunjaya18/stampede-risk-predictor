// routes/risk.js
import { Router } from 'express';
import { predictRisk, computeRuleScore, getRiskLevel, getModelInfo } from '../ml/riskModel.js';

const router = Router();

// POST /api/risk/analyze — main risk analysis endpoint
router.post('/analyze', (req, res, next) => {
  try {
    const params = req.body;
    if (!params || typeof params.density === 'undefined') {
      return res.status(400).json({ error: 'Missing required parameter: density' });
    }

    const result = predictRisk(params);
    res.json({ success: true, ...result, params, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

// GET /api/risk/model-info
router.get('/model-info', (req, res) => {
  res.json(getModelInfo());
});

export default router;
