import React, { useState, useRef, useEffect, useCallback } from 'react'
import { useStore } from '../store/useStore'
import { getCrowdGuidance } from '../utils/api'
import toast from 'react-hot-toast'

const STATUS_COLOR  = { NORMAL:'#00d68f', STRESSED:'#ffb800', PANIC:'#ff4500', CRITICAL:'#ff2244' }
const PRESSURE_COL  = { CLEAR:'#00d68f', MODERATE:'#ffb800', CONGESTED:'#ff2244' }
const ROUTE_COLORS  = ['#00d68f','#4da6ff','#ffb800','#ff9900','#c084fc','#38bdf8','#a3e635','#fb923c','#f472b6','#34d399']

// Exit positions for the mini venue map (normalized 0–1)
const EXIT_POSITIONS_NORM = [
  { nx: 0.5,  ny: 0.04 }, { nx: 0.5,  ny: 0.96 },
  { nx: 0.04, ny: 0.5  }, { nx: 0.96, ny: 0.5  },
  { nx: 0.25, ny: 0.04 }, { nx: 0.75, ny: 0.04 },
  { nx: 0.25, ny: 0.96 }, { nx: 0.75, ny: 0.96 },
  { nx: 0.04, ny: 0.25 }, { nx: 0.96, ny: 0.25 },
  { nx: 0.04, ny: 0.75 }, { nx: 0.96, ny: 0.75 },
]

function MultiRouteMap({ guidance, numExits }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !guidance?.exitRoutes?.length) return
    const ctx = canvas.getContext('2d')
    const W = canvas.width, H = canvas.height
    const margin = 28

    ctx.fillStyle = '#0c0c10'; ctx.fillRect(0, 0, W, H)

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.025)'; ctx.lineWidth = 0.5
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke() }
    for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke() }

    // Venue boundary
    ctx.strokeStyle = '#4da6ff33'; ctx.lineWidth = 1.5
    ctx.strokeRect(margin, margin, W-2*margin, H-2*margin)

    // Crowd center — danger zone
    const dg = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, 100)
    dg.addColorStop(0, 'rgba(255,34,68,0.18)'); dg.addColorStop(1, 'transparent')
    ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(W/2, H/2, 100, 0, Math.PI*2); ctx.fill()
    ctx.fillStyle = 'rgba(255,34,68,0.5)'; ctx.font = 'bold 9px Share Tech Mono'
    ctx.fillText('CROWD', W/2-18, H/2-4)
    ctx.fillText('CENTER', W/2-20, H/2+7)

    // Build exit pixel positions
    const exits = EXIT_POSITIONS_NORM.slice(0, Math.min(numExits, EXIT_POSITIONS_NORM.length)).map(p => ({
      cx: margin + p.nx * (W - 2*margin),
      cy: margin + p.ny * (H - 2*margin),
    }))

    const routes = guidance.exitRoutes || []
    const numRoutesToDraw = Math.min(routes.length, exits.length)

    // Draw route lines first (behind exit circles)
    routes.slice(0, numRoutesToDraw).forEach((route, idx) => {
      const exitPos = exits[idx]   // index-based, guaranteed valid
      const col     = route.color || ROUTE_COLORS[idx % ROUTE_COLORS.length]

      // Wide soft corridor
      const grd = ctx.createLinearGradient(W/2, H/2, exitPos.cx, exitPos.cy)
      grd.addColorStop(0, col + '06')
      grd.addColorStop(0.5, col + '1a')
      grd.addColorStop(1, col + '44')
      ctx.beginPath(); ctx.strokeStyle = grd; ctx.lineWidth = 10; ctx.setLineDash([10,5])
      ctx.moveTo(W/2, H/2); ctx.lineTo(exitPos.cx, exitPos.cy); ctx.stroke(); ctx.setLineDash([])

      // Center solid line
      ctx.beginPath(); ctx.strokeStyle = col + '99'; ctx.lineWidth = 1.5
      ctx.moveTo(W/2, H/2); ctx.lineTo(exitPos.cx, exitPos.cy); ctx.stroke()

      // Arrow midpoint
      const mx = (W/2 + exitPos.cx) * 0.55, my = (H/2 + exitPos.cy) * 0.55
      const angle = Math.atan2(exitPos.cy - H/2, exitPos.cx - W/2)
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.moveTo(mx + Math.cos(angle)*9,   my + Math.sin(angle)*9)
      ctx.lineTo(mx + Math.cos(angle-2.5)*6, my + Math.sin(angle-2.5)*6)
      ctx.lineTo(mx + Math.cos(angle+2.5)*6, my + Math.sin(angle+2.5)*6)
      ctx.closePath(); ctx.fill()

      // Percent label
      ctx.fillStyle = col; ctx.font = 'bold 9px Share Tech Mono'
      const lx = mx + Math.cos(angle - Math.PI/2)*14 - 10
      const ly = my + Math.sin(angle - Math.PI/2)*14
      ctx.fillText(`${route.percentOfCrowd}%`, lx, ly)
    })

    // Draw exit circles on top
    routes.slice(0, numRoutesToDraw).forEach((route, idx) => {
      const exitPos = exits[idx]   // index-based
      const col     = route.color || ROUTE_COLORS[idx % ROUTE_COLORS.length]
      const isSafe  = route.currentPressure === 'CLEAR'

      // Pulse ring
      const t = Date.now() / 800
      ctx.beginPath(); ctx.arc(exitPos.cx, exitPos.cy, 14 + Math.sin(t + idx)*3, 0, Math.PI*2)
      ctx.strokeStyle = col + '44'; ctx.lineWidth = 1.5; ctx.stroke()

      // Exit circle
      ctx.beginPath(); ctx.arc(exitPos.cx, exitPos.cy, 11, 0, Math.PI*2)
      ctx.fillStyle = col + '33'; ctx.fill()
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke()

      // Priority number
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Share Tech Mono'
      ctx.fillText(`${idx+1}`, exitPos.cx-3, exitPos.cy+4)

      // Zone label above
      ctx.fillStyle = col; ctx.font = '7px Share Tech Mono'
      const zone = route.assignedZone?.split(' ')[0] || ''
      ctx.fillText(zone, exitPos.cx - zone.length*3, exitPos.cy - 16)
    })

    // Legend
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.font = '7px Share Tech Mono'
    ctx.fillText('% = crowd share per exit', margin+2, H-margin+14)

  }, [guidance, numExits])

  return (
    <canvas ref={canvasRef} width={480} height={340}
      style={{ width:'100%', maxWidth:480, display:'block', border:'1px solid #252530', background:'#0c0c10' }} />
  )
}

export default function CrowdManagerPage() {
  const { params } = useStore()
  const [guidance,     setGuidance]     = useState(null)
  const [loading,      setLoading]      = useState(false)
  const [panicLevel,   setPanicLevel]   = useState(0.3)
  const [liveMode,     setLiveMode]     = useState(false)
  const liveRef = useRef(null)

  const fetchGuidance = useCallback(async (panic = panicLevel) => {
    setLoading(true)
    try {
      const numExits  = parseInt(params.exits) || 10
      const attendance = parseInt(params.attendance) || 10000

      // Simulate realistic exit pressures across all exits
      const exitLabels = ['North Exit','South Exit','West Exit','East Exit','Gate A','Gate B','Gate C','Gate D','Gate E','Gate F','Gate G','Gate H']
      const exitPressures = Array.from({ length: numExits }, (_, i) => {
        // Simulate uneven pressure — first few exits get more traffic naturally
        const naturalBias = i < 2 ? 1.8 : i < 4 ? 1.3 : 1.0
        const count = Math.round(Math.random() * (attendance / numExits / 8) * naturalBias * (1 + panic))
        return {
          label:    exitLabels[i % exitLabels.length],
          count,
          pressure: count > 30 ? 'CONGESTED' : count > 15 ? 'MODERATE' : 'CLEAR',
        }
      })
      exitPressures.sort((a, b) => a.count - b.count)  // least congested first

      const congestionZones = panic > 0.4 ? [
        { zone: 'Center', count: Math.round(attendance / 40) },
        { zone: 'Main Entry', count: Math.round(attendance / 70) },
      ] : []

      const res = await getCrowdGuidance({
        ...params,
        panicLevel: panic,
        congestionZones,
        exitPressures,
        factors: Object.entries(params).filter(([,v]) => typeof v === 'boolean' && v).map(([k]) => k),
      })
      setGuidance(res.guidance)
    } catch (err) {
      toast.error('AI guidance failed: ' + err.message)
    } finally {
      setLoading(false)
    }
  }, [params, panicLevel])

  useEffect(() => {
    if (liveMode) {
      fetchGuidance()
      liveRef.current = setInterval(() => fetchGuidance(), 30000)
    } else {
      clearInterval(liveRef.current)
    }
    return () => clearInterval(liveRef.current)
  }, [liveMode, fetchGuidance])

  const statusColor = STATUS_COLOR[guidance?.situationStatus] || '#ff4500'
  const isCritical  = ['CRITICAL','PANIC'].includes(guidance?.situationStatus)
  const numExits    = parseInt(params.exits) || 10

  return (
    <div className="max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-widest">🧠 AI CROWD MANAGER</h1>
          <p className="font-mono text-xs mt-1" style={{ color: '#555568' }}>
            Splits crowd across {numExits} exits · Real-time safe routing · Prevents single-exit rush
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setLiveMode(v => !v)}
            className="px-3 py-2 font-mono text-xs"
            style={{
              background: liveMode ? 'rgba(0,214,143,0.12)' : '#141418',
              border: `1px solid ${liveMode ? '#00d68f44' : '#252530'}`,
              color: liveMode ? '#00d68f' : '#555568', cursor: 'pointer',
            }}>
            {liveMode ? '⏸ STOP LIVE' : '▶ LIVE (30s)'}
          </button>
          <button onClick={() => fetchGuidance()} disabled={loading}
            className="px-4 py-2 font-mono text-sm tracking-wider"
            style={{
              background: loading ? '#252530' : '#ff4500', color: '#fff',
              border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
            }}>
            {loading ? '⏳ AI THINKING...' : '🧠 GET MULTI-ROUTE GUIDANCE'}
          </button>
        </div>
      </div>

      {/* Panic slider */}
      <div className="mb-4 p-4 flex items-center gap-4 flex-wrap"
        style={{ background: '#141418', border: '1px solid #252530' }}>
        <span className="font-mono text-xs whitespace-nowrap" style={{ color: '#555568' }}>SIMULATE PANIC LEVEL</span>
        <input type="range" min={0} max={1} step={0.05} value={panicLevel}
          onChange={e => setPanicLevel(parseFloat(e.target.value))} className="flex-1" style={{ minWidth: 120 }} />
        <span className="font-mono text-sm whitespace-nowrap" style={{
          color: panicLevel > 0.7 ? '#ff2244' : panicLevel > 0.4 ? '#ff4500' : panicLevel > 0.2 ? '#ffb800' : '#00d68f',
        }}>
          {Math.round(panicLevel*100)}% — {panicLevel > 0.7 ? 'CRITICAL PANIC' : panicLevel > 0.4 ? 'HIGH PANIC' : panicLevel > 0.2 ? 'MODERATE STRESS' : 'CALM'}
        </span>
      </div>

      {!guidance && !loading && (
        <div className="p-16 text-center" style={{ background: '#141418', border: '1px solid #252530' }}>
          <div className="text-6xl mb-4">🧠</div>
          <div className="font-display text-4xl mb-3" style={{ color: '#252530' }}>AI CROWD MANAGER</div>
          <div className="font-mono text-xs mb-6" style={{ color: '#333340' }}>
            AI will split {parseInt(params.attendance).toLocaleString()} people across {numExits} exits to prevent dangerous crowding at any single exit
          </div>
          <button onClick={() => fetchGuidance()}
            className="px-8 py-4 font-mono text-sm"
            style={{ background: '#ff4500', color: '#fff', border: 'none', cursor: 'pointer' }}>
            🧠 GET AI GUIDANCE
          </button>
        </div>
      )}

      {loading && (
        <div className="p-16 text-center" style={{ background: '#141418', border: '1px solid #252530' }}>
          <div className="text-5xl mb-4 animate-pulse">🧠</div>
          <div className="font-mono text-sm animate-pulse" style={{ color: '#ff4500' }}>
            AI computing optimal crowd split across {numExits} exits...
          </div>
        </div>
      )}

      {guidance && !loading && (
        <div className="space-y-4 animate-in">

          {/* Status banner */}
          <div className={`p-4 ${isCritical ? 'alert-flash' : ''}`}
            style={{ background: `${statusColor}12`, border: `2px solid ${statusColor}44` }}>
            <div className="flex items-center gap-6 flex-wrap">
              <div>
                <div className="font-mono text-xs mb-1" style={{ color: '#555568' }}>STATUS</div>
                <div className="font-display text-3xl" style={{ color: statusColor }}>{guidance.situationStatus}</div>
              </div>
              <div className="flex-1">
                <div className="font-mono text-xs mb-1" style={{ color: '#555568' }}>OVERALL INSTRUCTION</div>
                <div className="text-base font-semibold" style={{ color: '#e6e6f0', lineHeight: 1.5 }}>
                  {guidance.overallInstruction}
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono text-xs mb-1" style={{ color: '#555568' }}>EVAC TIME</div>
                <div className="font-display text-2xl" style={{ color: statusColor }}>{guidance.estimatedEvacTime}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-xs mb-1" style={{ color: '#555568' }}>EXITS USED</div>
                <div className="font-display text-2xl" style={{ color: '#00d68f' }}>{guidance.exitRoutes?.length || numExits}</div>
              </div>
            </div>
            {guidance.crowdSplitStrategy && (
              <div className="mt-3 font-mono text-xs p-2"
                style={{ background: 'rgba(0,0,0,0.3)', color: '#a0a0b8', borderLeft: `3px solid ${statusColor}` }}>
                📊 SPLIT STRATEGY: {guidance.crowdSplitStrategy}
              </div>
            )}
          </div>

          <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>

            {/* LEFT */}
            <div className="space-y-4">

              {/* Multi-route map */}
              <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
                <div className="font-mono text-xs tracking-widest mb-3" style={{ color: '#555568' }}>
                  🗺 MULTI-ROUTE EXIT MAP — {numExits} EXITS
                </div>
                <MultiRouteMap guidance={guidance} numExits={numExits} />
                <div className="mt-2 font-mono text-xs" style={{ color: '#333340' }}>
                  Each colored line = one exit route · % = share of crowd assigned to that exit
                </div>
              </div>

              {/* Exit route table */}
              <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
                <div className="font-mono text-xs tracking-widest mb-3" style={{ color: '#555568' }}>
                  🚪 ALL EXITS — CROWD SPLIT PLAN
                </div>

                {/* Table header */}
                <div className="grid font-mono text-xs mb-2 px-2"
                  style={{ gridTemplateColumns: '28px 1fr 60px 55px 70px', color: '#333340' }}>
                  <span>#</span><span>EXIT</span><span>ZONE</span><span>STATUS</span><span>CROWD%</span>
                </div>

                <div className="space-y-1">
                  {(guidance.exitRoutes || []).map((route, i) => {
                    const col = route.color || ROUTE_COLORS[i % ROUTE_COLORS.length]
                    const pc  = PRESSURE_COL[route.currentPressure] || '#ffb800'
                    return (
                      <div key={i} className="grid items-center px-2 py-2 gap-2"
                        style={{
                          gridTemplateColumns: '28px 1fr 60px 55px 70px',
                          background: `${col}0c`,
                          border: `1px solid ${col}22`,
                        }}>
                        <div className="font-display text-lg" style={{ color: col }}>{i+1}</div>
                        <div>
                          <div className="font-mono text-xs" style={{ color: '#e6e6f0' }}>{route.exitId}</div>
                          <div className="font-mono" style={{ fontSize:9, color: '#555568' }}>{route.instruction?.slice(0, 35)}…</div>
                        </div>
                        <div className="font-mono text-xs" style={{ color: col, fontSize: 9 }}>
                          {route.assignedZone?.split(' ').slice(0,2).join(' ')}
                        </div>
                        <div className="font-mono text-xs" style={{ color: pc }}>{route.currentPressure}</div>
                        <div className="flex items-center gap-1">
                          <div style={{ flex:1, height:4, background:'#252530', borderRadius:2 }}>
                            <div style={{ width:`${route.percentOfCrowd}%`, height:'100%', background: col, borderRadius:2 }} />
                          </div>
                          <span className="font-mono text-xs" style={{ color: col, minWidth:28 }}>{route.percentOfCrowd}%</span>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Summary */}
                <div className="mt-3 p-2 font-mono text-xs flex gap-4 flex-wrap"
                  style={{ background: '#0f0f12', color: '#555568' }}>
                  <span>Total exits: <strong style={{ color: '#00d68f' }}>{guidance.exitRoutes?.length}</strong></span>
                  <span>Total crowd: <strong style={{ color: '#e6e6f0' }}>
                    {(guidance.exitRoutes || []).reduce((s, r) => s + (r.percentOfCrowd||0), 0)}%
                  </strong></span>
                  <span>Safest: <strong style={{ color: guidance.exitRoutes?.[0]?.color || '#00d68f' }}>
                    {guidance.exitRoutes?.[0]?.exitId}
                  </strong></span>
                </div>
              </div>
            </div>

            {/* RIGHT */}
            <div className="space-y-4">

              {/* Per-person instructions */}
              <div className="p-4" style={{
                background: isCritical ? 'rgba(255,34,68,0.06)' : '#141418',
                border: `1px solid ${isCritical ? 'rgba(255,34,68,0.3)' : '#252530'}`,
              }}>
                <div className="font-mono text-xs tracking-widest mb-3" style={{ color: '#ff4500' }}>
                  👥 STEP-BY-STEP — PEOPLE IN PANIC
                </div>
                <div className="space-y-2">
                  {(guidance.panicInstructions || []).map((inst, i) => (
                    <div key={i} className="flex gap-3 p-2" style={{ background: '#0f0f12', border: '1px solid #1a1a20' }}>
                      <span className="font-display text-xl w-7 flex-shrink-0" style={{ color: '#ff4500' }}>{i+1}</span>
                      <span className="text-sm" style={{ color: '#e6e6f0', lineHeight: 1.6 }}>{inst}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* PA Broadcast */}
              <div className="p-4" style={{ background: 'rgba(77,166,255,0.06)', border: '1px solid rgba(77,166,255,0.25)' }}>
                <div className="font-mono text-xs tracking-widest mb-2" style={{ color: '#4da6ff' }}>
                  📢 PA BROADCAST — COPY & ANNOUNCE
                </div>
                <div className="text-sm mb-3 italic" style={{ color: '#c0c0d4', lineHeight: 1.8 }}>
                  "{guidance.broadcastMessage}"
                </div>
                <button
                  onClick={() => { navigator.clipboard.writeText(guidance.broadcastMessage || ''); toast.success('Copied!') }}
                  className="font-mono text-xs px-3 py-1.5"
                  style={{ background:'#0f0f12', border:'1px solid #4da6ff33', color:'#4da6ff', cursor:'pointer' }}>
                  📋 COPY FOR PA
                </button>
              </div>

              {/* Safe zones */}
              <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
                <div className="font-mono text-xs tracking-widest mb-3" style={{ color: '#00d68f' }}>
                  ✅ SAFEST AREAS TO MOVE TO
                </div>
                <div className="space-y-2">
                  {(guidance.safeZones || []).map((zone, i) => (
                    <div key={i} className="p-2" style={{ background:'rgba(0,214,143,0.05)', border:'1px solid rgba(0,214,143,0.18)' }}>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-mono text-xs px-1.5 py-0.5"
                          style={{ background:'rgba(0,214,143,0.12)', color:'#00d68f', border:'1px solid rgba(0,214,143,0.25)' }}>
                          {zone.direction}
                        </span>
                        <span className="font-mono text-xs" style={{ color:'#e6e6f0' }}>{zone.label}</span>
                      </div>
                      <div className="font-mono text-xs" style={{ color:'#555568' }}>{zone.description}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Security actions */}
              <div className="p-4" style={{ background:'#141418', border:'1px solid #252530' }}>
                <div className="font-mono text-xs tracking-widest mb-3" style={{ color:'#ffb800' }}>
                  👮 SECURITY TEAM — ACTION LIST
                </div>
                <div className="space-y-1">
                  {(guidance.securityActions || []).map((action, i) => (
                    <div key={i} className="flex gap-2 text-xs p-2" style={{ background:'#0f0f12' }}>
                      <span style={{ color:'#ffb800', flexShrink:0 }}>{String(i+1).padStart(2,'0')}.</span>
                      <span style={{ color:'#c0c0d4', lineHeight:1.6 }}>{action}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom row */}
          <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>

            {/* Assembly points */}
            <div className="p-4" style={{ background:'#141418', border:'1px solid #252530' }}>
              <div className="font-mono text-xs tracking-widest mb-3" style={{ color:'#4da6ff' }}>⬡ ASSEMBLY POINTS</div>
              <div className="space-y-2">
                {(guidance.assemblyPoints || []).map((ap, i) => (
                  <div key={i} className="p-2" style={{ background:'rgba(77,166,255,0.06)', border:'1px solid rgba(77,166,255,0.15)' }}>
                    <div className="font-mono text-sm mb-0.5" style={{ color:'#4da6ff' }}>{ap.label}</div>
                    <div className="font-mono text-xs" style={{ color:'#555568' }}>📍 {ap.location}</div>
                    {ap.capacity && <div className="font-mono text-xs mt-0.5" style={{ color:'#333340' }}>Capacity: {ap.capacity.toLocaleString()}</div>}
                  </div>
                ))}
              </div>
            </div>

            {/* Do NOT do */}
            <div className="p-4" style={{ background:'rgba(255,34,68,0.04)', border:'1px solid rgba(255,34,68,0.2)' }}>
              <div className="font-mono text-xs tracking-widest mb-3" style={{ color:'#ff2244' }}>🚫 DO NOT DO</div>
              <div className="space-y-1">
                {(guidance.doNotDo || []).map((item, i) => (
                  <div key={i} className="flex gap-2 text-xs p-2" style={{ background:'rgba(255,34,68,0.06)' }}>
                    <span style={{ color:'#ff2244', flexShrink:0 }}>✗</span>
                    <span style={{ color:'#c0c0d4', lineHeight:1.6 }}>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-center">
            <button onClick={() => fetchGuidance()}
              className="px-6 py-2 font-mono text-xs"
              style={{ background:'#141418', border:'1px solid #252530', color:'#555568', cursor:'pointer' }}>
              🔄 REFRESH GUIDANCE
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
