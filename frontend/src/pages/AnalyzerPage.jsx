import React from 'react'
import { useStore } from '../store/useStore'
import { useRiskAnalysis } from '../hooks/useRiskAnalysis'
import ParameterPanel from '../components/ParameterPanel'
import RiskGauge from '../components/RiskGauge'

const LEVEL_COLOR = {
  CRITICAL: '#ff2244', HIGH: '#ff4500', MODERATE: '#ffb800',
  LOW: '#4da6ff', MINIMAL: '#00d68f',
}

export default function AnalyzerPage() {
  const { riskResult, riskLoading, riskError, aiAdvice, aiLoading, setActiveTab } = useStore()
  const { runAnalysis, fetchAiAdvice } = useRiskAnalysis()

  const handleAnalyze = async () => {
    const result = await runAnalysis()
    if (result) fetchAiAdvice(result)
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-4">
        <h1 className="font-display text-3xl tracking-widest">RISK ANALYZER</h1>
        <p className="font-mono text-xs mt-1" style={{ color: '#555568' }}>
          Configure parameters → Analyze → View results across all tabs
        </p>
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: '340px 1fr' }}>

        {/* LEFT — Parameters */}
        <div className="space-y-4">
          <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
            <ParameterPanel />
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-1 gap-2">
            <button onClick={handleAnalyze} disabled={riskLoading}
              className="w-full py-3 font-mono text-sm tracking-widest transition-all"
              style={{
                background: riskLoading ? '#252530' : '#ff4500',
                color: riskLoading ? '#555568' : '#fff',
                border: 'none', cursor: riskLoading ? 'not-allowed' : 'pointer',
              }}>
              {riskLoading ? '⏳ ANALYZING...' : '▶ ANALYZE RISK'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setActiveTab('simulation')} disabled={!riskResult}
                className="py-2 font-mono text-xs tracking-wider transition-all"
                style={{
                  background: '#0f0f12', border: '1px solid #252530',
                  color: riskResult ? '#4da6ff' : '#333340',
                  cursor: riskResult ? 'pointer' : 'not-allowed',
                }}>
                🎬 SIMULATION
              </button>
              <button onClick={() => setActiveTab('crowd-manager')} disabled={!riskResult}
                className="py-2 font-mono text-xs tracking-wider transition-all"
                style={{
                  background: '#0f0f12', border: '1px solid #252530',
                  color: riskResult ? '#00d68f' : '#333340',
                  cursor: riskResult ? 'pointer' : 'not-allowed',
                }}>
                🧠 AI MANAGER
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT — Results */}
        <div className="space-y-4">
          {riskError && (
            <div className="p-4 font-mono text-sm" style={{ background: 'rgba(255,34,68,0.08)', border: '1px solid rgba(255,34,68,0.3)', color: '#ff2244' }}>
              ❌ {riskError}
            </div>
          )}

          {!riskResult && !riskLoading && !riskError && (
            <div className="p-12 text-center" style={{ background: '#141418', border: '1px solid #252530' }}>
              <div className="font-display text-4xl mb-3" style={{ color: '#252530' }}>AWAITING ANALYSIS</div>
              <div className="font-mono text-xs" style={{ color: '#333340' }}>
                Set parameters and click ANALYZE RISK
              </div>
            </div>
          )}

          {riskLoading && (
            <div className="p-12 text-center" style={{ background: '#141418', border: '1px solid #252530' }}>
              <div className="font-mono text-xs animate-pulse" style={{ color: '#ff4500' }}>
                ⏳ RUNNING HYBRID RISK ANALYSIS...
              </div>
              <div className="font-mono text-xs mt-2" style={{ color: '#333340' }}>
                Rule Engine + Gradient Boosting ML
              </div>
            </div>
          )}

          {riskResult && !riskLoading && (
            <>
              <RiskGauge result={riskResult} />

              {/* Parameter summary */}
              <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
                <div className="font-mono text-xs tracking-widest mb-3" style={{ color: '#555568' }}>ANALYZED PARAMETERS</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'DENSITY', value: `${riskResult.params?.density} p/m²` },
                    { label: 'ATTENDANCE', value: parseInt(riskResult.params?.attendance).toLocaleString() },
                    { label: 'CAPACITY', value: `${riskResult.params?.capacity}%` },
                    { label: 'EXITS', value: riskResult.params?.exits },
                    { label: 'SECURITY', value: `1:${riskResult.params?.security}` },
                    { label: 'EVENT', value: riskResult.params?.eventType?.replace(/_/g,' ').toUpperCase() },
                  ].map(p => (
                    <div key={p.label} className="px-2 py-2" style={{ background: '#0f0f12', border: '1px solid #1a1a20' }}>
                      <div className="font-mono text-xs mb-0.5" style={{ color: '#333340' }}>{p.label}</div>
                      <div className="font-mono text-sm" style={{ color: '#e6e6f0' }}>{p.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Active risk factors */}
              {riskResult.params && Object.entries(riskResult.params).filter(([k, v]) => typeof v === 'boolean' && v).length > 0 && (
                <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
                  <div className="font-mono text-xs tracking-widest mb-2" style={{ color: '#555568' }}>ACTIVE RISK FACTORS</div>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(riskResult.params)
                      .filter(([k, v]) => typeof v === 'boolean' && v)
                      .map(([k]) => (
                        <span key={k} className="px-2 py-1 font-mono text-xs"
                          style={{ background: 'rgba(255,69,0,0.1)', border: '1px solid rgba(255,69,0,0.3)', color: '#ff4500' }}>
                          {k.replace(/([A-Z])/g, ' $1').toUpperCase()}
                        </span>
                      ))}
                  </div>
                </div>
              )}

              {/* AI Advice inline */}
              {aiLoading && (
                <div className="p-4 font-mono text-xs animate-pulse" style={{ background: '#141418', border: '1px solid #252530', color: '#555568' }}>
                  🤖 AI Advisor generating recommendations...
                </div>
              )}

              {aiAdvice && !aiLoading && (
                <div className="p-4 space-y-3" style={{ background: '#141418', border: `1px solid ${LEVEL_COLOR[aiAdvice.alertLevel] || '#252530'}33` }}>
                  <div className="font-mono text-xs tracking-widest" style={{ color: '#555568' }}>🤖 AI ADVISOR SUMMARY</div>
                  <p className="text-sm leading-relaxed" style={{ color: '#a0a0b8' }}>{aiAdvice.summary}</p>

                  {aiAdvice.immediateActions?.length > 0 && (
                    <div>
                      <div className="font-mono text-xs mb-2" style={{ color: '#ff4500' }}>IMMEDIATE ACTIONS</div>
                      <div className="space-y-1">
                        {aiAdvice.immediateActions.map((a, i) => (
                          <div key={i} className="flex gap-2 text-sm" style={{ color: '#a0a0b8' }}>
                            <span style={{ color: '#ff4500' }}>{String(i + 1).padStart(2, '0')}.</span>
                            <span>{a}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <button onClick={() => setActiveTab('ai-advisor')}
                    className="font-mono text-xs px-3 py-1.5 transition-colors"
                    style={{ background: '#0f0f12', border: '1px solid #252530', color: '#4da6ff', cursor: 'pointer' }}>
                    → Full AI Advisor →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
