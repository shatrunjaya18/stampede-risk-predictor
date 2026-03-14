import { useCallback } from 'react'
import { useStore } from '../store/useStore'
import { analyzeRisk, getAiAdvice, checkAlerts } from '../utils/api'
import toast from 'react-hot-toast'

export function useRiskAnalysis() {
  const {
    params, setRiskResult, setRiskLoading, setRiskError,
    setAiAdvice, setAiLoading, setActiveAlert,
  } = useStore()

  const runAnalysis = useCallback(async () => {
    setRiskLoading(true)
    setRiskError(null)

    try {
      // 1. Run hybrid risk analysis (rule + ML)
      const result = await analyzeRisk(params)
      setRiskResult(result)

      // 2. Check alert thresholds in background
      checkAlerts(params).then(alertRes => {
        if (alertRes.shouldAlert) {
          setActiveAlert(alertRes.alert)
          if (alertRes.shouldEvacuate) {
            toast.error('🚨 CRITICAL: Evacuate immediately!', { duration: 10000 })
          } else {
            toast.error(`⚠️ ${alertRes.level} RISK — Security team alerted`, { duration: 6000 })
          }
        }
      }).catch(() => {}) // non-blocking

      return result
    } catch (err) {
      setRiskError(err.message)
      toast.error('Analysis failed: ' + err.message)
      throw err
    } finally {
      setRiskLoading(false)
    }
  }, [params])

  const fetchAiAdvice = useCallback(async (riskResult) => {
    setAiLoading(true)
    try {
      const res = await getAiAdvice({
        ...riskResult,
        factors: Object.entries(params)
          .filter(([k, v]) => typeof v === 'boolean' && v)
          .map(([k]) => k),
        params,
      })
      setAiAdvice(res.advice)
      return res.advice
    } catch (err) {
      toast.error('AI Advisor unavailable: ' + err.message)
    } finally {
      setAiLoading(false)
    }
  }, [params])

  return { runAnalysis, fetchAiAdvice }
}
