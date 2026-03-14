import React, { useState } from 'react'
import { useStore } from '../store/useStore'
import { optimizeLayout } from '../utils/api'
import toast from 'react-hot-toast'

export default function LayoutOptimizerPage() {
  const { params, optimizerResult, optimizerLoading, setOptimizerResult, setOptimizerLoading } = useStore()
  const [result, setResult] = useState(optimizerResult)

  const handleOptimize = async () => {
    setOptimizerLoading(true)
    try {
      const res = await optimizeLayout(params)
      setResult(res)
      setOptimizerResult(res)
      toast.success('Layout optimization complete!')
    } catch (err) {
      toast.error('Optimizer failed: ' + err.message)
    } finally {
      setOptimizerLoading(false)
    }
  }

  const LEVEL_COLOR = { CRITICAL:'#ff2244',HIGH:'#ff4500',MODERATE:'#ffb800',LOW:'#4da6ff',MINIMAL:'#00d68f' }
  const scoreColor = (s) => s >= 70 ? '#ff2244' : s >= 50 ? '#ff4500' : s >= 30 ? '#ffb800' : '#00d68f'

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-widest">🔧 LAYOUT OPTIMIZER</h1>
          <p className="font-mono text-xs mt-1" style={{ color: '#555568' }}>
            AI tests exit/security configurations to find the safest layout
          </p>
        </div>
        <button onClick={handleOptimize} disabled={optimizerLoading}
          className="px-4 py-2 font-mono text-sm tracking-wider"
          style={{ background: optimizerLoading ? '#252530' : '#ff4500', color: '#fff', border: 'none', cursor: optimizerLoading ? 'not-allowed' : 'pointer' }}>
          {optimizerLoading ? '⏳ OPTIMIZING...' : '🔧 OPTIMIZE LAYOUT'}
        </button>
      </div>

      {!result && !optimizerLoading && (
        <div className="p-16 text-center" style={{ background: '#141418', border: '1px solid #252530' }}>
          <div className="font-display text-4xl mb-3" style={{ color: '#252530' }}>OPTIMIZER READY</div>
          <p className="font-mono text-xs mb-6" style={{ color: '#333340' }}>
            Tests {6 * 5} exit/security configurations against your current parameters
          </p>
          <button onClick={handleOptimize}
            className="px-6 py-3 font-mono text-sm"
            style={{ background: '#ff4500', color: '#fff', border: 'none', cursor: 'pointer' }}>
            🔧 OPTIMIZE LAYOUT
          </button>
        </div>
      )}

      {optimizerLoading && (
        <div className="p-16 text-center" style={{ background: '#141418', border: '1px solid #252530' }}>
          <div className="font-mono text-sm animate-pulse" style={{ color: '#ff4500' }}>
            ⏳ Testing exit and security configurations...
          </div>
          <div className="font-mono text-xs mt-2" style={{ color: '#333340' }}>Testing 30 configurations</div>
        </div>
      )}

      {result && !optimizerLoading && (
        <div className="space-y-4 animate-in">
          {/* Current vs Optimal */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'CURRENT RISK', value: result.currentScore, desc: `${params.exits} exits, 1:${params.security} security` },
              { label: 'OPTIMAL RISK', value: result.optimal?.score, desc: `${result.optimal?.exits} exits, 1:${result.optimal?.security} security` },
              { label: 'IMPROVEMENT', value: result.improvement, desc: 'risk points reduced', isImprovement: true },
            ].map(s => (
              <div key={s.label} className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
                <div className="font-mono text-xs mb-2" style={{ color: '#555568' }}>{s.label}</div>
                <div className="font-display text-5xl" style={{ color: s.isImprovement ? '#00d68f' : scoreColor(s.value) }}>
                  {s.isImprovement ? '-' : ''}{s.value}
                </div>
                <div className="font-mono text-xs mt-1" style={{ color: '#333340' }}>{s.desc}</div>
              </div>
            ))}
          </div>

          {/* Recommendation */}
          <div className="p-4" style={{ background: 'rgba(0,214,143,0.06)', border: '1px solid rgba(0,214,143,0.25)' }}>
            <div className="font-mono text-xs mb-2" style={{ color: '#00d68f' }}>✅ OPTIMAL CONFIGURATION</div>
            <p className="text-sm" style={{ color: '#c0c0d4', lineHeight: '1.7' }}>{result.recommendation}</p>
          </div>

          {/* Top 3 configurations */}
          <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
            <div className="font-mono text-xs tracking-widest mb-3" style={{ color: '#555568' }}>TOP 3 SAFE CONFIGURATIONS</div>
            <div className="space-y-2">
              {result.top3Configurations?.map((c, i) => (
                <div key={i} className="flex items-center gap-4 px-3 py-2"
                  style={{ background: i === 0 ? 'rgba(0,214,143,0.06)' : '#0f0f12', border: `1px solid ${i===0?'rgba(0,214,143,0.2)':'#1a1a20'}` }}>
                  <span className="font-display text-2xl w-8" style={{ color: i === 0 ? '#00d68f' : '#333340' }}>
                    #{i + 1}
                  </span>
                  <div className="flex-1 grid grid-cols-3 gap-4">
                    <div>
                      <div className="font-mono text-xs" style={{ color: '#555568' }}>EXITS</div>
                      <div className="font-mono text-sm" style={{ color: '#e6e6f0' }}>{c.exits}</div>
                    </div>
                    <div>
                      <div className="font-mono text-xs" style={{ color: '#555568' }}>SECURITY</div>
                      <div className="font-mono text-sm" style={{ color: '#e6e6f0' }}>1:{c.security}</div>
                    </div>
                    <div>
                      <div className="font-mono text-xs" style={{ color: '#555568' }}>RISK SCORE</div>
                      <div className="font-mono text-sm" style={{ color: scoreColor(c.score) }}>{c.score}</div>
                    </div>
                  </div>
                  {/* Mini bar */}
                  <div className="w-24 h-1.5" style={{ background: '#252530' }}>
                    <div style={{ width: `${c.score}%`, height: '100%', background: scoreColor(c.score) }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* All configs chart */}
          <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
            <div className="font-mono text-xs tracking-widest mb-3" style={{ color: '#555568' }}>
              ALL {result.allConfigurations?.length} CONFIGURATIONS TESTED
            </div>
            <div className="flex items-end gap-0.5" style={{ height: '80px' }}>
              {result.allConfigurations?.map((c, i) => (
                <div key={i} title={`Exits:${c.exits} Sec:${c.security} Score:${c.score}`}
                  style={{
                    flex: 1, height: `${c.score}%`,
                    background: scoreColor(c.score),
                    opacity: 0.7,
                    transition: 'opacity 0.1s',
                    cursor: 'pointer',
                  }}
                  onMouseOver={e => e.target.style.opacity = 1}
                  onMouseOut={e => e.target.style.opacity = 0.7}
                />
              ))}
            </div>
            <div className="flex justify-between font-mono text-xs mt-1" style={{ color: '#333340' }}>
              <span>Low exits</span><span>High exits →</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
