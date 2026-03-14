import React from 'react'
import { useStore } from '../store/useStore'

const EVENT_TYPES = [
  { value: 'conference',          label: 'Conference' },
  { value: 'sports_match',        label: 'Sports Match' },
  { value: 'music_concert',       label: 'Music Concert' },
  { value: 'religious_gathering', label: 'Religious Gathering' },
  { value: 'political_rally',     label: 'Political Rally' },
  { value: 'parade',              label: 'Parade / Procession' },
  { value: 'nightclub',           label: 'Nightclub / Indoor' },
  { value: 'kumbh_mela',          label: 'Kumbh Mela' },
  { value: 'mass_gathering',      label: 'Mass Gathering' },
  { value: 'emergency_evacuation',label: 'Emergency Evacuation' },
]

const CROWD_TYPES = [
  { value: 'mixed_general',     label: 'Mixed General' },
  { value: 'youth_heavy',       label: 'Youth Heavy' },
  { value: 'elderly',           label: 'Elderly / Disabled' },
  { value: 'agitated',          label: 'Agitated' },
  { value: 'high_intoxication', label: 'High Intoxication' },
]

const RISK_FACTORS = [
  { key: 'bottleneck',  label: 'Bottleneck', icon: '⚠' },
  { key: 'surge',       label: 'Surge Events', icon: '↑' },
  { key: 'narrow',      label: 'Narrow Paths', icon: '⟶' },
  { key: 'alcohol',     label: 'Alcohol', icon: '🍺' },
  { key: 'night',       label: 'Night Event', icon: '🌙' },
  { key: 'rain',        label: 'Rain / Wet', icon: '🌧' },
  { key: 'poorComms',   label: 'Poor Comms', icon: '📵' },
  { key: 'elevated',    label: 'Elevated Area', icon: '📐' },
  { key: 'unplanned',   label: 'Unplanned', icon: '❓' },
  { key: 'vip',         label: 'VIP Barriers', icon: '▣' },
  { key: 'singleEntry', label: 'Single Entry', icon: '🚪' },
  { key: 'evacuation',  label: 'Evacuation', icon: '🚨' },
]

function SliderField({ label, paramKey, min, max, step = 1, unit, format }) {
  const { params, setParam } = useStore()
  const value = params[paramKey]
  const display = format ? format(value) : `${value}${unit || ''}`

  return (
    <div className="mb-4">
      <div className="flex justify-between items-center mb-1">
        <label className="text-xs font-mono tracking-wider" style={{ color: '#555568' }}>{label}</label>
        <span className="text-sm font-mono" style={{ color: '#e6e6f0' }}>{display}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => setParam(paramKey, parseFloat(e.target.value))}
        className="w-full"
      />
      <div className="flex justify-between text-xs font-mono mt-0.5" style={{ color: '#333340' }}>
        <span>{min}{unit}</span><span>{max}{unit}</span>
      </div>
    </div>
  )
}

export default function ParameterPanel({ compact = false }) {
  const { params, setParam } = useStore()

  return (
    <div className={compact ? '' : 'space-y-1'}>
      {/* Crowd Parameters */}
      <div className="mb-2">
        <div className="text-xs font-mono tracking-widest mb-3" style={{ color: '#555568', letterSpacing: '0.15em' }}>
          CROWD PARAMETERS
        </div>

        <SliderField label="CROWD DENSITY" paramKey="density" min={0.5} max={10} step={0.1} unit=" p/m²" />
        <SliderField label="ATTENDANCE" paramKey="attendance" min={100} max={100000} step={100}
          format={v => parseInt(v).toLocaleString() + ' ppl'} />
        <SliderField label="VENUE CAPACITY" paramKey="capacity" min={30} max={150} step={1} unit="%" />
        <SliderField label="NUMBER OF EXITS" paramKey="exits" min={1} max={12} step={1} unit=" exits" />
        <SliderField label="SECURITY RATIO" paramKey="security" min={5} max={200} step={5}
          format={v => `1 : ${v}`} />
        <SliderField label="TEMPERATURE" paramKey="temperature" min={-5} max={48} step={1} unit="°C" />
      </div>

      {/* Selects */}
      <div className="mb-4 grid grid-cols-1 gap-3">
        <div>
          <label className="text-xs font-mono tracking-wider block mb-1" style={{ color: '#555568' }}>EVENT TYPE</label>
          <select value={params.eventType} onChange={e => setParam('eventType', e.target.value)}
            className="w-full text-xs font-mono px-2 py-2 outline-none appearance-none"
            style={{ background: '#0f0f12', border: '1px solid #252530', color: '#e6e6f0' }}>
            {EVENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-mono tracking-wider block mb-1" style={{ color: '#555568' }}>CROWD TYPE</label>
          <select value={params.crowdType} onChange={e => setParam('crowdType', e.target.value)}
            className="w-full text-xs font-mono px-2 py-2 outline-none appearance-none"
            style={{ background: '#0f0f12', border: '1px solid #252530', color: '#e6e6f0' }}>
            {CROWD_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      </div>

      {/* Risk Factors */}
      <div>
        <div className="text-xs font-mono tracking-widest mb-2" style={{ color: '#555568', letterSpacing: '0.15em' }}>
          RISK FACTORS
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {RISK_FACTORS.map(f => (
            <button key={f.key}
              onClick={() => setParam(f.key, !params[f.key])}
              className="flex items-center gap-1.5 px-2 py-1.5 text-xs font-mono text-left transition-all"
              style={{
                background: params[f.key] ? 'rgba(255,69,0,0.12)' : '#0f0f12',
                border: `1px solid ${params[f.key] ? 'rgba(255,69,0,0.4)' : '#252530'}`,
                color: params[f.key] ? '#ff4500' : '#555568',
              }}>
              <span>{f.icon}</span>
              <span className="truncate">{f.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
