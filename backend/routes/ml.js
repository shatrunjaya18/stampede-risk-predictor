// routes/ml.js
import { Router } from 'express';
import { predictRisk, getModelInfo } from '../ml/riskModel.js';

const router = Router();

// POST /api/ml/predict
router.post('/predict', (req, res, next) => {
  try {
    const params = req.body;
    const result = predictRisk(params);
    res.json({ success: true, prediction: result });
  } catch (err) {
    next(err);
  }
});

// GET /api/ml/info
router.get('/info', (req, res) => {
  res.json(getModelInfo());
});

export default router;
