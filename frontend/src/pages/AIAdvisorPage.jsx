import React, { useState } from 'react'
import { useStore } from '../store/useStore'
import { useRiskAnalysis } from '../hooks/useRiskAnalysis'
import toast from 'react-hot-toast'

const LEVEL_COLOR = {
  CRITICAL:'#ff2244', HIGH:'#ff4500', MODERATE:'#ffb800',
  LOW:'#4da6ff', MINIMAL:'#00d68f',
  SAFE:'#00d68f', MONITOR:'#4da6ff', WARNING:'#ffb800', DANGER:'#ff4500', EVACUATE:'#ff2244',
}

export default function AIAdvisorPage() {
  const { riskResult, aiAdvice, aiLoading, setActiveTab } = useStore()
  const { runAnalysis, fetchAiAdvice } = useRiskAnalysis()
  const [localAdvice, setLocalAdvice] = useState(aiAdvice)

  const handleGetAdvice = async () => {
    let result = riskResult
    if (!result) {
      toast('Running analysis first...')
      result = await runAnalysis()
    }
    if (result) {
      const adv = await fetchAiAdvice(result)
      setLocalAdvice(adv)
    }
  }

  const advice = localAdvice || aiAdvice
  const levelColor = LEVEL_COLOR[advice?.alertLevel] || '#ff4500'

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-widest">🤖 AI RISK ADVISOR</h1>
          <p className="font-mono text-xs mt-1" style={{ color: '#555568' }}>
            Powered by Google Gemini 1.5 Flash · FREE · No credit card needed
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {!riskResult && (
            <button onClick={() => setActiveTab('analyzer')}
              className="px-3 py-1.5 font-mono text-xs"
              style={{ background: '#141418', border: '1px solid #ffb80033', color: '#ffb800', cursor: 'pointer' }}>
              ← Run Analyzer First
            </button>
          )}
          <button onClick={handleGetAdvice} disabled={aiLoading}
            className="px-4 py-2 font-mono text-sm tracking-wider"
            style={{ background: aiLoading ? '#252530' : '#ff4500', color: '#fff', border: 'none', cursor: aiLoading ? 'not-allowed' : 'pointer' }}>
            {aiLoading ? '⏳ GEMINI THINKING...' : '🤖 GET AI ADVICE'}
          </button>
        </div>
      </div>

      {/* Setup notice */}
      <div className="mb-4 p-3 font-mono text-xs" style={{ background: 'rgba(77,166,255,0.06)', border: '1px solid rgba(77,166,255,0.2)', color: '#4da6ff' }}>
        💡 <strong>Free Setup:</strong> Get your free Gemini API key at{' '}
        <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer"
          style={{ color: '#4da6ff', textDecoration: 'underline' }}>
          aistudio.google.com/app/apikey
        </a>
        {' '}→ add to <code style={{ color: '#ffb800' }}>backend/.env</code> as{' '}
        <code style={{ color: '#ffb800' }}>GEMINI_API_KEY=...</code>
        {' '}· Free tier: 15 req/min, 1M tokens/day.
      </div>

      {!advice && !aiLoading && (
        <div className="p-16 text-center" style={{ background: '#141418', border: '1px solid #252530' }}>
          <div className="text-5xl mb-3">🤖</div>
          <div className="font-display text-4xl mb-3" style={{ color: '#252530' }}>AI ADVISOR</div>
          <div className="font-mono text-xs mb-6" style={{ color: '#333340' }}>
            Run analysis then click GET AI ADVICE for Gemini's expert assessment
          </div>
          <button onClick={handleGetAdvice}
            className="px-6 py-3 font-mono text-sm"
            style={{ background: '#ff4500', color: '#fff', border: 'none', cursor: 'pointer' }}>
            🤖 GET AI ADVICE
          </button>
        </div>
      )}

      {aiLoading && (
        <div className="p-16 text-center" style={{ background: '#141418', border: '1px solid #252530' }}>
          <div className="text-4xl mb-4 animate-pulse">🤖</div>
          <div className="font-mono text-sm animate-pulse" style={{ color: '#ff4500' }}>
            Gemini AI is analyzing crowd risk...
          </div>
          <div className="font-mono text-xs mt-2" style={{ color: '#333340' }}>
            Generating expert safety recommendations
          </div>
        </div>
      )}

      {advice && !aiLoading && (
        <div className="space-y-4 animate-in">
          {/* Alert level + summary */}
          <div className="p-5" style={{ background: '#141418', border: `2px solid ${levelColor}33` }}>
            <div className="flex items-center gap-3 mb-3 flex-wrap">
              <span className="font-mono text-xs px-3 py-1.5 tracking-widest"
                style={{ background: `${levelColor}22`, color: levelColor, border: `1px solid ${levelColor}44` }}>
                {advice.alertLevel || 'ASSESSED'}
              </span>
              <span className="font-mono text-xs" style={{ color: '#555568' }}>
                🤖 GEMINI AI ADVISORY STATUS
              </span>
            </div>
            <p className="text-sm leading-relaxed" style={{ color: '#c0c0d4', lineHeight: '1.8' }}>
              {advice.summary}
            </p>
          </div>

          <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>
            {/* Critical factors */}
            {advice.criticalFactors?.length > 0 && (
              <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
                <div className="font-mono text-xs tracking-widest mb-3" style={{ color: '#555568' }}>
                  ⚠ CRITICAL FACTORS
                </div>
                <div className="space-y-2">
                  {advice.criticalFactors.map((f, i) => {
                    const fc = f.severity==='HIGH' ? '#ff2244' : f.severity==='MED' ? '#ffb800' : '#4da6ff'
                    return (
                      <div key={i} className="flex gap-3 p-2" style={{ background: '#0f0f12' }}>
                        <span className="font-mono text-xs px-1.5 py-0.5 flex-shrink-0"
                          style={{ background: `${fc}18`, color: fc, border: `1px solid ${fc}33` }}>
                          {f.severity}
                        </span>
                        <div>
                          <div className="font-mono text-xs mb-0.5" style={{ color: '#e6e6f0' }}>{f.factor}</div>
                          <div className="text-xs" style={{ color: '#555568' }}>{f.impact}</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Immediate actions */}
            {advice.immediateActions?.length > 0 && (
              <div className="p-4" style={{ background: '#141418', border: '1px solid #ff450033' }}>
                <div className="font-mono text-xs tracking-widest mb-3" style={{ color: '#ff4500' }}>
                  🚨 IMMEDIATE ACTIONS
                </div>
                <div className="space-y-2">
                  {advice.immediateActions.map((a, i) => (
                    <div key={i} className="flex gap-3 text-sm">
                      <span className="font-mono text-xs flex-shrink-0" style={{ color: '#ff4500' }}>
                        {String(i+1).padStart(2,'0')}.
                      </span>
                      <span style={{ color: '#c0c0d4', lineHeight: '1.6' }}>{a}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Preventive recommendations */}
          {advice.preventiveRecommendations?.length > 0 && (
            <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
              <div className="font-mono text-xs tracking-widest mb-3" style={{ color: '#00d68f' }}>
                ✅ PREVENTIVE RECOMMENDATIONS
              </div>
              <div className="grid gap-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
                {advice.preventiveRecommendations.map((r, i) => (
                  <div key={i} className="flex gap-2 text-sm p-2" style={{ background: '#0f0f12' }}>
                    <span style={{ color: '#00d68f', flexShrink: 0 }}>→</span>
                    <span style={{ color: '#a0a0b8', lineHeight: '1.6' }}>{r}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Evacuation protocol */}
          {advice.evacuationProtocol && (
            <div className="p-4" style={{ background: 'rgba(255,34,68,0.06)', border: '1px solid rgba(255,34,68,0.25)' }}>
              <div className="font-mono text-xs tracking-widest mb-2" style={{ color: '#ff2244' }}>
                🚨 EVACUATION PROTOCOL
              </div>
              <p className="text-sm leading-relaxed" style={{ color: '#c0c0d4' }}>
                {advice.evacuationProtocol}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
