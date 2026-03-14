// routes/simulation.js
import { Router } from 'express';
import { analyzeSimulation } from '../ai/advisorService.js';

const router = Router();

// POST /api/simulation/analyze
router.post('/analyze', async (req, res, next) => {
  try {
    const result = await analyzeSimulation(req.body);
    res.json({ success: true, analysis: result });
  } catch (err) {
    next(err);
  }
});

export default router;
