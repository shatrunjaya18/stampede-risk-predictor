import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 45000,
})

api.interceptors.response.use(
  res => res.data,
  err => {
    const msg = err.response?.data?.error || err.message || 'Network error'
    return Promise.reject(new Error(msg))
  }
)

export const analyzeRisk       = (params)   => api.post('/risk/analyze', params)
export const mlPredict         = (params)   => api.post('/ml/predict', params)
export const getAiAdvice       = (data)     => api.post('/ai/advice', data)
export const optimizeLayout    = (data)     => api.post('/ai/optimize-layout', data)
export const checkAlerts       = (params)   => api.post('/alerts/check', params)
export const generateAlert     = (data)     => api.post('/ai/generate-alert', data)
export const generateReport    = (data)     => api.post('/ai/incident-report', data)
export const analyzeSimulation = (data)     => api.post('/simulation/analyze', data)
export const detectDensity     = (formData) => api.post('/vision/detect-density', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
})

export const getCrowdGuidance = (data) => api.post('/crowd-manager/guidance', data)
export default api
