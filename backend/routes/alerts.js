// routes/alerts.js
import { Router } from 'express';
import { generateAlert } from '../ai/advisorService.js';
import { predictRisk } from '../ml/riskModel.js';

const router = Router();

// POST /api/alerts/check — check params and return alert if needed
router.post('/check', async (req, res, next) => {
  try {
    const params = req.body;
    const riskResult = predictRisk(params);

    const alert = await generateAlert({
      hybridScore: riskResult.hybridScore,
      level: riskResult.level,
      params,
    });

    res.json({
      success: true,
      riskScore: riskResult.hybridScore,
      level: riskResult.level,
      shouldAlert: alert.shouldAlert,
      shouldEvacuate: alert.shouldEvacuate,
      alert,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
