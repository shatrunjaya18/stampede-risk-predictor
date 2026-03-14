import React, { useState, useEffect, useCallback } from 'react'
import { useStore } from '../store/useStore'

const DENSITY_LEVELS = [
  { value: 0, label: 'EMPTY',    color: '#1a1a22', textColor: '#333340' },
  { value: 1, label: 'SAFE',     color: '#00d68f', textColor: '#000' },
  { value: 2, label: 'CAUTION',  color: '#ffb800', textColor: '#000' },
  { value: 3, label: 'HIGH',     color: '#ff4500', textColor: '#fff' },
  { value: 4, label: 'CRITICAL', color: '#ff2244', textColor: '#fff' },
]

const VENUE_GRIDS = {
  sports_match:        { cols: 12, rows: 8,  name: 'Cricket/Football Stadium' },
  music_concert:       { cols: 10, rows: 8,  name: 'Concert Arena' },
  religious_gathering: { cols: 8,  rows: 12, name: 'Religious Ground' },
  kumbh_mela:          { cols: 14, rows: 10, name: 'Kumbh Mela Ground' },
  political_rally:     { cols: 14, rows: 6,  name: 'Rally Ground' },
  parade:              { cols: 18, rows: 4,  name: 'Parade Route' },
  conference:          { cols: 8,  rows: 6,  name: 'Conference Hall' },
  nightclub:           { cols: 6,  rows: 6,  name: 'Indoor Venue' },
  emergency_evacuation:{ cols: 10, rows: 8,  name: 'Evacuation Zone' },
}

const DEFAULT_GRID = { cols: 10, rows: 8, name: 'General Venue' }

export default function HeatmapPage() {
  const { params } = useStore()
  const layout = VENUE_GRIDS[params.eventType] || DEFAULT_GRID
  const [grid, setGrid] = useState([])
  const [selectedZone, setSelectedZone] = useState(null)
  const [autoFilled, setAutoFilled] = useState(false)

  // ── Init grid ─────────────────────────────────────────────────
  useEffect(() => {
    setGrid(Array.from({ length: layout.rows }, () => Array(layout.cols).fill(0)))
    setAutoFilled(false)
  }, [params.eventType])

  // ── Auto fill from parameters ─────────────────────────────────
  const autoFill = useCallback(() => {
    const density = parseFloat(params.density)
    const capacity = parseFloat(params.capacity)
    const newGrid = Array.from({ length: layout.rows }, (_, ri) =>
      Array.from({ length: layout.cols }, (_, ci) => {
        // Center bias - simulate crowd concentrating at focal point
        const cx = layout.cols / 2, cy = layout.rows / 2
        const dist = Math.hypot(ci - cx, ri - cy) / Math.hypot(cx, cy)
        const centerBias = 1 - dist * 0.6

        // Score from density + capacity + center bias + noise
        const base = (density / 10) * centerBias * (capacity / 100)
        const noise = (Math.random() - 0.3) * 0.3
        const score = base + noise

        if (score < 0.15) return 0
        if (score < 0.35) return 1
        if (score < 0.55) return 2
        if (score < 0.75) return 3
        return 4
      })
    )
    setGrid(newGrid)
    setAutoFilled(true)
  }, [params, layout])

  const cycleCell = (ri, ci) => {
    setGrid(prev => {
      const next = prev.map(r => [...r])
      next[ri][ci] = (next[ri][ci] + 1) % 5
      return next
    })
  }

  // ── Stats ─────────────────────────────────────────────────────
  const flat = grid.flat()
  const total = flat.length
  const counts = [0, 1, 2, 3, 4].map(v => flat.filter(c => c === v).length)
  const criticalZones = flat.filter(v => v >= 3).length
  const overallRisk = total > 0
    ? Math.round((flat.reduce((s, v) => s + v, 0) / (total * 4)) * 100)
    : 0

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-widest">ZONE HEATMAP</h1>
          <p className="font-mono text-xs mt-1" style={{ color: '#555568' }}>
            {layout.name} · {layout.cols}×{layout.rows} zones · Click cell to cycle density
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setGrid(Array.from({ length: layout.rows }, () => Array(layout.cols).fill(0)))}
            className="px-3 py-1.5 font-mono text-xs"
            style={{ background: '#141418', border: '1px solid #252530', color: '#555568', cursor: 'pointer' }}>
            RESET
          </button>
          <button onClick={autoFill}
            className="px-3 py-1.5 font-mono text-xs"
            style={{ background: '#0f0f12', border: '1px solid #4da6ff33', color: '#4da6ff', cursor: 'pointer' }}>
            AUTO FILL FROM PARAMS
          </button>
        </div>
      </div>

      {autoFilled && (
        <div className="mb-3 px-3 py-2 font-mono text-xs"
          style={{ background: 'rgba(77,166,255,0.06)', border: '1px solid rgba(77,166,255,0.2)', color: '#4da6ff' }}>
          ✓ Grid auto-filled from parameters: density {params.density} p/m², capacity {params.capacity}%,
          event: {params.eventType.replace(/_/g, ' ')}
        </div>
      )}

      <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 280px' }}>
        {/* Grid */}
        <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${layout.cols}, 1fr)`, gap: '2px' }}>
            {grid.map((row, ri) =>
              row.map((val, ci) => {
                const level = DENSITY_LEVELS[val]
                const isSelected = selectedZone?.ri === ri && selectedZone?.ci === ci
                return (
                  <div key={`${ri}-${ci}`}
                    onClick={() => { cycleCell(ri, ci); setSelectedZone({ ri, ci, val: (val + 1) % 5 }) }}
                    title={`Zone ${ri+1}-${ci+1}: ${level.label} (${['Empty','0-2','2-4','4-6','6+'][val]} p/m²)`}
                    style={{
                      aspectRatio: '1', background: level.color,
                      opacity: val === 0 ? 0.25 : 0.85,
                      cursor: 'pointer', borderRadius: '1px',
                      border: isSelected ? '1px solid white' : '1px solid transparent',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '8px', color: level.textColor, fontFamily: 'Share Tech Mono',
                      transition: 'opacity 0.1s',
                    }}>
                    {val > 0 ? val : ''}
                  </div>
                )
              })
            )}
          </div>

          {/* Legend */}
          <div className="flex gap-3 mt-3 flex-wrap">
            {DENSITY_LEVELS.map(l => (
              <div key={l.value} className="flex items-center gap-1.5">
                <div style={{ width: 14, height: 14, background: l.color, opacity: l.value === 0 ? 0.3 : 0.85, borderRadius: '1px' }} />
                <span className="font-mono text-xs" style={{ color: '#555568' }}>
                  {l.label}
                  {l.value > 0 && <span style={{ color: '#333340' }}> · {['','0-2','2-4','4-6','6+'][l.value]}p/m²</span>}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Stats panel */}
        <div className="space-y-3">
          {/* Overall risk */}
          <div className="p-4" style={{ background: '#141418', border: `1px solid ${criticalZones > 3 ? '#ff244433' : '#252530'}` }}>
            <div className="font-mono text-xs mb-2" style={{ color: '#555568' }}>VENUE RISK LEVEL</div>
            <div className="font-display text-5xl mb-1"
              style={{ color: overallRisk >= 70 ? '#ff2244' : overallRisk >= 50 ? '#ff4500' : overallRisk >= 30 ? '#ffb800' : '#00d68f' }}>
              {overallRisk}%
            </div>
            <div className="h-1.5 mb-2" style={{ background: '#252530' }}>
              <div className="h-full transition-all"
                style={{ width: `${overallRisk}%`, background: overallRisk >= 70 ? '#ff2244' : overallRisk >= 50 ? '#ff4500' : '#ffb800' }} />
            </div>
            {criticalZones > 0 && (
              <div className="font-mono text-xs" style={{ color: '#ff2244' }}>
                ⚠ {criticalZones} CRITICAL ZONES
              </div>
            )}
          </div>

          {/* Zone counts */}
          {DENSITY_LEVELS.slice(1).map((l, i) => (
            <div key={l.value} className="flex items-center gap-3 px-3 py-2"
              style={{ background: '#0f0f12', border: '1px solid #1a1a20' }}>
              <div style={{ width: 10, height: 10, background: l.color, borderRadius: '1px', flexShrink: 0 }} />
              <span className="font-mono text-xs flex-1" style={{ color: '#a0a0b8' }}>{l.label}</span>
              <span className="font-display text-xl" style={{ color: l.color }}>{counts[l.value]}</span>
              <span className="font-mono text-xs" style={{ color: '#333340' }}>
                {total > 0 ? Math.round(counts[l.value]/total*100) : 0}%
              </span>
            </div>
          ))}

          {/* Params summary */}
          <div className="p-3" style={{ background: '#141418', border: '1px solid #252530' }}>
            <div className="font-mono text-xs mb-2" style={{ color: '#555568' }}>FROM ANALYZER</div>
            <div className="space-y-1">
              {[
                ['Density', `${params.density} p/m²`],
                ['Attendance', parseInt(params.attendance).toLocaleString()],
                ['Capacity', `${params.capacity}%`],
                ['Exits', params.exits],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between font-mono text-xs">
                  <span style={{ color: '#555568' }}>{k}</span>
                  <span style={{ color: '#e6e6f0' }}>{v}</span>
                </div>
              ))}
            </div>
          </div>

          {selectedZone && (
            <div className="p-3 animate-in" style={{ background: '#141418', border: '1px solid #ff450033' }}>
              <div className="font-mono text-xs mb-1" style={{ color: '#555568' }}>SELECTED ZONE</div>
              <div className="font-mono text-sm" style={{ color: '#e6e6f0' }}>
                Row {selectedZone.ri + 1}, Col {selectedZone.ci + 1}
              </div>
              <div className="font-mono text-xs mt-1" style={{ color: DENSITY_LEVELS[selectedZone.val || 0].color }}>
                {DENSITY_LEVELS[selectedZone.val || 0].label}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
