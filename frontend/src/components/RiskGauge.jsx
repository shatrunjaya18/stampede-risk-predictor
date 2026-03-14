import React from 'react'

const LEVEL_COLOR = {
  CRITICAL: '#ff2244', HIGH: '#ff4500', MODERATE: '#ffb800',
  LOW: '#4da6ff', MINIMAL: '#00d68f',
}

export default function RiskGauge({ result }) {
  if (!result) return null
  const { hybridScore, mlScore, ruleScore, level, probability } = result
  const color = LEVEL_COLOR[level] || '#ff4500'

  return (
    <div className="p-5 animate-in" style={{ background: '#141418', border: '1px solid #252530' }}>
      {/* Main score */}
      <div className="flex items-end gap-4 mb-4">
        <div>
          <div className="font-display text-8xl leading-none" style={{ color }}>{hybridScore}</div>
          <div className="font-mono text-xs tracking-widest mt-1" style={{ color }}>HYBRID RISK SCORE</div>
        </div>
        <div className="pb-2">
          <div className="font-display text-3xl" style={{ color }}>{level}</div>
          <div className="font-mono text-xs" style={{ color: '#555568' }}>
            Stampede probability: <strong style={{ color }}>{Math.round(probability * 100)}%</strong>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 mb-4" style={{ background: '#252530' }}>
        <div className="h-full transition-all duration-700"
          style={{ width: `${hybridScore}%`, background: color, boxShadow: `0 0 8px ${color}` }} />
      </div>

      {/* Sub-scores */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'RULE-BASED', value: ruleScore, desc: 'Deterministic' },
          { label: 'ML PREDICTION', value: mlScore, desc: 'Gradient Boost' },
          { label: 'HYBRID FINAL', value: hybridScore, desc: '50/50 blend' },
        ].map(s => (
          <div key={s.label} style={{ background: '#0f0f12', border: '1px solid #252530', padding: '10px 12px' }}>
            <div className="font-mono text-xs mb-1" style={{ color: '#555568', letterSpacing: '0.1em' }}>{s.label}</div>
            <div className="font-display text-3xl" style={{ color: s.label === 'HYBRID FINAL' ? color : '#e6e6f0' }}>{s.value}</div>
            <div className="font-mono text-xs mt-1" style={{ color: '#333340' }}>{s.desc}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
