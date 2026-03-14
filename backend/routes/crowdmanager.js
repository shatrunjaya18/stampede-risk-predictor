// routes/crowdmanager.js
import { Router } from 'express'
import { generateCrowdGuidance } from '../ai/advisorService.js'

const router = Router()

// POST /api/crowd-manager/guidance
router.post('/guidance', async (req, res, next) => {
  try {
    const guidance = await generateCrowdGuidance(req.body)
    res.json({ success: true, guidance })
  } catch (err) {
    next(err)
  }
})

export default router
