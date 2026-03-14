// routes/vision.js
import { Router } from 'express';
import multer from 'multer';
import { detectCrowdDensity } from '../vision/densityDetection.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// POST /api/vision/detect-density
router.post('/detect-density', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded' });
    const result = await detectCrowdDensity(req.file.buffer, req.file.mimetype);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

export default router;
