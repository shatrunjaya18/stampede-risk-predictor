import React, { useEffect, useRef, useState, useCallback } from 'react'
import { useStore } from '../store/useStore'
import { getCrowdGuidance } from '../utils/api'
import toast from 'react-hot-toast'

const VENUE_BLUEPRINTS = {
  sports_match:         { name: 'Sports Stadium',    shape: 'oval',        color: '#4da6ff' },
  music_concert:        { name: 'Concert Arena',     shape: 'rectangular', color: '#ff4500' },
  religious_gathering:  { name: 'Religious Venue',   shape: 'open',        color: '#ffb800' },
  kumbh_mela:           { name: 'Kumbh Mela Ground', shape: 'open',        color: '#ff9900' },
  political_rally:      { name: 'Rally Ground',      shape: 'rectangular', color: '#ff2244' },
  parade:               { name: 'Parade Route',      shape: 'corridor',    color: '#00d68f' },
  emergency_evacuation: { name: 'Evacuation Mode',   shape: 'rectangular', color: '#ff2244' },
}
const DEFAULT_BLUEPRINT = { name: 'General Venue', shape: 'rectangular', color: '#4da6ff' }

// Route colours matching backend ROUTE_COLORS
const ROUTE_COLORS = ['#00d68f','#4da6ff','#ffb800','#ff9900','#c084fc','#38bdf8','#a3e635','#fb923c','#f472b6','#34d399']

function buildExits(W, H, count, margin) {
  const positions = [
    { cx: W*0.5,        cy: margin,        label: 'North Exit' },
    { cx: W*0.5,        cy: H-margin,      label: 'South Exit' },
    { cx: margin,       cy: H*0.5,         label: 'West Exit'  },
    { cx: W-margin,     cy: H*0.5,         label: 'East Exit'  },
    { cx: W*0.25,       cy: margin,        label: 'Gate A'     },
    { cx: W*0.75,       cy: margin,        label: 'Gate B'     },
    { cx: W*0.25,       cy: H-margin,      label: 'Gate C'     },
    { cx: W*0.75,       cy: H-margin,      label: 'Gate D'     },
    { cx: margin,       cy: H*0.25,        label: 'Gate E'     },
    { cx: W-margin,     cy: H*0.25,        label: 'Gate F'     },
    { cx: margin,       cy: H*0.75,        label: 'Gate G'     },
    { cx: W-margin,     cy: H*0.75,        label: 'Gate H'     },
  ]
  return positions.slice(0, Math.min(count, positions.length))
}

export default function SimulationPage() {
  const canvasRef    = useRef(null)
  const animRef      = useRef(null)
  const particlesRef = useRef([])
  const aiRoutesRef  = useRef([])   // array of {exit, color, percent}

  const { params } = useStore()
  const [running,      setRunning]      = useState(false)
  const [panicLevel,   setPanicLevel]   = useState(0)
  const [stats,        setStats]        = useState({ avgPanic: 0, exitPressure: 0, count: 0 })
  const [aiGuidance,   setAiGuidance]   = useState(null)
  const [loadingRoute, setLoadingRoute] = useState(false)

  const SCALE    = params.attendance > 1000 ? Math.ceil(params.attendance / 1000) : 1
  const dotCount = Math.min(1000, params.attendance)
  const secDots  = Math.max(1, Math.round(dotCount / params.security))

  // ── Build particles ──────────────────────────────────────────
  const buildParticles = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const W = canvas.width, H = canvas.height
    const margin   = 36
    const density  = parseFloat(params.density)
    const capacity = parseFloat(params.capacity)
    const zoneR = Math.min(W, H) * (0.45 - (density - 0.5) / 9.5 * 0.28)
    let zoneCX = W*0.5, zoneCY = H*0.5
    if (params.eventType === 'music_concert') zoneCY = H*0.55
    if (params.eventType === 'parade') { zoneCX = W*0.3; zoneCY = H*0.5 }

    const overflow  = Math.max(0, (capacity - 100) / 100)
    const particles = []
    const routes    = aiRoutesRef.current   // existing route assignments

    for (let i = 0; i < dotCount; i++) {
      const isSecurity = i < secDots
      let x, y
      if (!isSecurity && overflow > 0 && Math.random() < overflow) {
        x = margin + Math.random() * (W - 2*margin)
        y = margin + Math.random() * (H - 2*margin)
      } else {
        const angle = Math.random() * Math.PI * 2
        const r     = Math.sqrt(Math.random()) * zoneR
        x = Math.max(margin, Math.min(W-margin, zoneCX + Math.cos(angle)*r))
        y = Math.max(margin, Math.min(H-margin, zoneCY + Math.sin(angle)*r))
      }

      // Assign to a route proportionally (if routes exist)
      let assignedRoute = null
      if (!isSecurity && routes.length > 0) {
        const rand = Math.random() * 100
        let cumulative = 0
        for (const rt of routes) {
          cumulative += rt.percent
          if (rand <= cumulative) { assignedRoute = rt; break }
        }
        if (!assignedRoute) assignedRoute = routes[routes.length - 1]
      }

      particles.push({
        x, y,
        vx: (Math.random()-0.5) * (params.alcohol ? 1.2 : 0.6),
        vy: (Math.random()-0.5) * (params.alcohol ? 1.2 : 0.6),
        panic:      Math.random() * 0.1,
        isSecurity,
        r:          isSecurity ? 3.5 : 3,
        route:      assignedRoute,   // { exit:{cx,cy,label}, color, percent }
        confused:   Math.random() < 0.1,  // 10% confused — ignore AI route
      })
    }
    particlesRef.current = particles
  }, [params, dotCount, secDots])

  // ── Fetch AI multi-route guidance ────────────────────────────
  const fetchAiRoutes = useCallback(async (panic = panicLevel) => {
    setLoadingRoute(true)
    try {
      const canvas  = canvasRef.current
      const W = canvas?.width || 800, H = canvas?.height || 480
      const margin  = 36
      const exits   = buildExits(W, H, params.exits, margin)

      // Build exit pressure from current particles
      const exitPressures = exits.map(e => {
        const count = particlesRef.current.filter(p => Math.hypot(p.x-e.cx, p.y-e.cy) < 50).length
        return {
          label:    e.label,
          cx: e.cx, cy: e.cy,
          count,
          pressure: count > 30 ? 'CONGESTED' : count > 15 ? 'MODERATE' : 'CLEAR',
        }
      })

      const res = await getCrowdGuidance({
        ...params,
        panicLevel: panic,
        exitPressures,
        congestionZones: [],
        factors: Object.entries(params).filter(([,v]) => typeof v === 'boolean' && v).map(([k]) => k),
      })

      const g = res.guidance
      setAiGuidance(g)

      // ── Build routes using INDEX-BASED matching (no string matching bugs) ──
      // Each AI exitRoute[i] maps to canvas exits[i] by position — guaranteed 1:1
      const aiExitRoutes = g.exitRoutes || []
      const numRoutes    = Math.min(aiExitRoutes.length, exits.length)

      const routes = aiExitRoutes.slice(0, numRoutes).map((route, idx) => {
        const canvasExit = exits[idx]   // guaranteed: idx always within exits array
        return {
          exit:        { cx: canvasExit.cx, cy: canvasExit.cy, label: canvasExit.label },
          color:       route.color || ROUTE_COLORS[idx % ROUTE_COLORS.length],
          percent:     route.percentOfCrowd || Math.round(100 / numRoutes),
          label:       route.exitId || canvasExit.label,
          zone:        route.assignedZone || `Zone ${idx + 1}`,
          safetyScore: route.safetyScore || Math.max(10, 90 - idx * 8),
          pressure:    route.currentPressure || 'CLEAR',
        }
      })

      // Normalise percents so they always sum to exactly 100
      const totalPct = routes.reduce((s, r) => s + r.percent, 0)
      if (totalPct > 0) {
        routes.forEach(r => { r.percent = Math.round((r.percent / totalPct) * 100) })
        // Fix rounding so last route makes up the remainder
        const roundedSum = routes.slice(0, -1).reduce((s, r) => s + r.percent, 0)
        if (routes.length > 0) routes[routes.length - 1].percent = 100 - roundedSum
      }

      aiRoutesRef.current = routes

      // ── Assign EVERY non-security particle to a route proportionally ──
      const crowdParticles = particlesRef.current.filter(p => !p.isSecurity)
      const total          = crowdParticles.length
      let assigned         = 0

      routes.forEach((rt, idx) => {
        const isLast   = idx === routes.length - 1
        const sliceSize = isLast ? total - assigned : Math.round((rt.percent / 100) * total)
        for (let i = assigned; i < Math.min(assigned + sliceSize, total); i++) {
          crowdParticles[i].route    = rt
          crowdParticles[i].confused = Math.random() < 0.06   // 6% confused
        }
        assigned += sliceSize
      })

      // Any remaining unassigned → give last route
      if (assigned < total && routes.length > 0) {
        for (let i = assigned; i < total; i++) {
          crowdParticles[i].route    = routes[routes.length - 1]
          crowdParticles[i].confused = false
        }
      }

      toast.success(`✓ AI split crowd across ${routes.length} exits`)
    } catch (err) {
      toast.error('AI route error: ' + err.message)
    } finally {
      setLoadingRoute(false)
    }
  }, [params, panicLevel])

  // ── Draw loop ────────────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx    = canvas.getContext('2d')
    const W = canvas.width, H = canvas.height
    const margin  = 36
    const exits   = buildExits(W, H, params.exits, margin)
    const blueprint = VENUE_BLUEPRINTS[params.eventType] || DEFAULT_BLUEPRINT

    let basePanic = 0
    if (params.bottleneck) basePanic += 0.08
    if (params.surge)      basePanic += 0.07
    if (params.narrow)     basePanic += 0.05
    if (params.alcohol)    basePanic += 0.06
    if (params.evacuation) basePanic += 0.25
    if (params.density > 7)    basePanic += 0.09
    if (params.capacity > 110) basePanic += 0.08
    const combinedPanic = Math.min(1, panicLevel + basePanic)

    const tempSpeed = params.temperature > 40 ? 0.45 : params.temperature > 35 ? 0.65 : params.temperature < 0 ? 0.6 : 1.0

    // Background
    ctx.fillStyle = params.night ? '#03030a' : '#0c0c10'
    ctx.fillRect(0, 0, W, H)

    // Grid
    ctx.strokeStyle = `${blueprint.color}14`; ctx.lineWidth = 0.5
    for (let x = margin; x < W-margin; x += 40) { ctx.beginPath(); ctx.moveTo(x,margin); ctx.lineTo(x,H-margin); ctx.stroke() }
    for (let y = margin; y < H-margin; y += 40) { ctx.beginPath(); ctx.moveTo(margin,y); ctx.lineTo(W-margin,y); ctx.stroke() }

    // Venue boundary
    ctx.strokeStyle = `${blueprint.color}55`; ctx.lineWidth = 1.5
    if (blueprint.shape === 'oval') {
      ctx.beginPath(); ctx.ellipse(W/2, H/2, W/2-margin, H/2-margin, 0, 0, Math.PI*2); ctx.stroke()
    } else if (blueprint.shape === 'corridor') {
      ctx.strokeRect(margin, H*0.3, W-2*margin, H*0.4)
    } else {
      ctx.strokeRect(margin, margin, W-2*margin, H-2*margin)
    }
    ctx.fillStyle = `${blueprint.color}60`; ctx.font = 'bold 9px Share Tech Mono'
    ctx.fillText(blueprint.name.toUpperCase(), margin+6, margin+14)

    // Danger zone
    const dg = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, 90)
    dg.addColorStop(0, `rgba(255,34,68,${Math.min(0.18, combinedPanic*0.22)})`)
    dg.addColorStop(1, 'transparent')
    ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(W/2, H/2, 90, 0, Math.PI*2); ctx.fill()

    // ── MULTI-ROUTE LINES ────────────────────────────────────────
    const routes = aiRoutesRef.current
    if (routes.length > 0) {
      routes.forEach(rt => {
        if (!rt.exit) return
        const { cx, cy } = rt.exit
        const col = rt.color

        // Route corridor (wide semi-transparent band)
        const grd = ctx.createLinearGradient(W/2, H/2, cx, cy)
        grd.addColorStop(0, col + '08')
        grd.addColorStop(0.5, col + '22')
        grd.addColorStop(1, col + '55')
        ctx.beginPath()
        ctx.strokeStyle = grd
        ctx.lineWidth = 8
        ctx.setLineDash([12, 6])
        ctx.moveTo(W/2, H/2); ctx.lineTo(cx, cy)
        ctx.stroke(); ctx.setLineDash([])

        // Thin solid center line
        ctx.beginPath()
        ctx.strokeStyle = col + 'aa'
        ctx.lineWidth = 1.5
        ctx.moveTo(W/2, H/2); ctx.lineTo(cx, cy)
        ctx.stroke()

        // Animated arrow at midpoint
        const mx = (W/2 + cx)/2, my = (H/2 + cy)/2
        const angle = Math.atan2(cy - H/2, cx - W/2)
        ctx.fillStyle = col
        ctx.beginPath()
        ctx.moveTo(mx + Math.cos(angle)*10, my + Math.sin(angle)*10)
        ctx.lineTo(mx + Math.cos(angle-2.5)*7, my + Math.sin(angle-2.5)*7)
        ctx.lineTo(mx + Math.cos(angle+2.5)*7, my + Math.sin(angle+2.5)*7)
        ctx.closePath(); ctx.fill()

        // Percentage label near arrow
        ctx.fillStyle = col; ctx.font = 'bold 9px Share Tech Mono'
        ctx.fillText(`${rt.percent}%`, mx + Math.cos(angle-1.5)*18 - 8, my + Math.sin(angle-1.5)*18 + 4)
      })

      // Zone assignment label in center
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.font = '8px Share Tech Mono'
      ctx.fillText('AI MULTI-ROUTE', W/2-40, H/2-14)
    }

    // ── EXITS with per-exit color & pressure ─────────────────────
    exits.forEach((e, i) => {
      const route = routes.find(r => r.exit?.label === e.label || r.label === e.label)
      const col   = route ? route.color : '#4da6ff'
      const count = particlesRef.current.filter(p => Math.hypot(p.x-e.cx, p.y-e.cy) < 40).length
      const pressure = count > 25 ? 'CONGESTED' : count > 12 ? 'MODERATE' : 'CLEAR'
      const pCol  = pressure === 'CONGESTED' ? '#ff2244' : pressure === 'MODERATE' ? '#ffb800' : col

      // Exit gate
      ctx.fillStyle = pCol + '33'
      ctx.fillRect(e.cx-18, e.cy-9, 36, 18)
      ctx.strokeStyle = pCol; ctx.lineWidth = route ? 2 : 1
      ctx.strokeRect(e.cx-18, e.cy-9, 36, 18)

      // Number
      ctx.fillStyle = pCol; ctx.font = `bold 8px Share Tech Mono`
      ctx.fillText(`E${i+1}`, e.cx-8, e.cy+3)

      // Count badge
      ctx.font = '7px Share Tech Mono'
      ctx.fillText(`${count}p`, e.cx-8, e.cy+13)

      // Route label if assigned
      if (route) {
        ctx.fillStyle = col + 'cc'; ctx.font = 'bold 7px Share Tech Mono'
        ctx.fillText(route.zone?.split(' ')[0] || '', e.cx-14, e.cy-12)
      }
    })

    // ── UPDATE & DRAW PARTICLES ──────────────────────────────────
    let totalPanic = 0, exitPressure = 0
    const particles = particlesRef.current

    particles.forEach(pp => {
      pp.panic = Math.min(1, pp.panic + combinedPanic*0.025 + Math.random()*combinedPanic*0.01)
      if (combinedPanic < 0.03) pp.panic = Math.max(0, pp.panic - 0.005)
      if (pp.isSecurity) pp.panic = Math.max(0, pp.panic - 0.03)
      totalPanic += pp.panic

      // Attractor logic
      let atX = W*0.5, atY = H*0.5, atStr = 0.01

      if (pp.isSecurity) {
        // Security stays near crowd center
        atX = W*0.5; atY = H*0.5; atStr = 0.005
      } else if (pp.confused || !pp.route) {
        // Confused people rush nearest exit
        let nearE = exits[0], nearD = Infinity
        exits.forEach(e => { const d = Math.hypot(pp.x-e.cx, pp.y-e.cy); if (d < nearD) { nearD = d; nearE = e } })
        atX = nearE.cx; atY = nearE.cy
        atStr = combinedPanic > 0.2 ? combinedPanic * 0.1 : 0.005
      } else if (pp.route && (combinedPanic > 0.1 || panicLevel > 0.05)) {
        // Follow assigned AI route
        atX = pp.route.exit.cx; atY = pp.route.exit.cy
        atStr = 0.012 + pp.panic * 0.1
      } else if (params.eventType === 'music_concert') {
        atX = W*0.5; atY = H*0.87; atStr = 0.012
      } else if (params.eventType === 'parade') {
        atX = W; atY = H*0.5; atStr = 0.008
      }

      const adx = atX-pp.x, ady = atY-pp.y, adist = Math.hypot(adx,ady)||1
      pp.vx += (adx/adist)*atStr*(1+pp.panic*1.5)
      pp.vy += (ady/adist)*atStr*(1+pp.panic*1.5)
      pp.vx += (Math.random()-0.5)*0.22
      pp.vy += (Math.random()-0.5)*0.22

      // Repulsion
      const sr = particles.length > 300 ? 0.07 : 0.28
      particles.forEach(o => {
        if (o === pp || Math.random() > sr) return
        const dx = pp.x-o.x, dy = pp.y-o.y, d = Math.hypot(dx,dy)
        if (d < 8 && d > 0) { pp.vx += dx/d*0.35; pp.vy += dy/d*0.35 }
      })

      const maxSpd = (1.6*tempSpeed) + pp.panic*4
      const spd    = Math.hypot(pp.vx, pp.vy)
      if (spd > maxSpd) { pp.vx = pp.vx/spd*maxSpd; pp.vy = pp.vy/spd*maxSpd }
      pp.vx *= 0.92; pp.vy *= 0.92
      pp.x  += pp.vx; pp.y  += pp.vy

      if (pp.x < margin)   { pp.x = margin;   pp.vx =  Math.abs(pp.vx)*0.5 }
      if (pp.x > W-margin) { pp.x = W-margin; pp.vx = -Math.abs(pp.vx)*0.5 }
      if (pp.y < margin)   { pp.y = margin;   pp.vy =  Math.abs(pp.vy)*0.5 }
      if (pp.y > H-margin) { pp.y = H-margin; pp.vy = -Math.abs(pp.vy)*0.5 }

      exits.forEach(e => { if (Math.hypot(pp.x-e.cx, pp.y-e.cy) < 30) exitPressure++ })

      // Draw particle
      if (pp.isSecurity) {
        ctx.fillStyle = '#4da6ff99'; ctx.shadowColor = '#4da6ff'; ctx.shadowBlur = 3
        ctx.fillRect(pp.x-pp.r, pp.y-pp.r, pp.r*2, pp.r*2)
        ctx.shadowBlur = 0; return
      }

      // Color: use route color if calm, panic colors if stressed
      let col
      if (pp.confused) {
        col = pp.panic > 0.5 ? '#ff2244' : '#ff4500'  // confused = orange/red
      } else if (pp.route && pp.panic < 0.55) {
        col = pp.route.color  // following AI route — show route color
      } else if (pp.panic > 0.78) { col = '#ff2244' }
      else if (pp.panic > 0.52)   { col = '#ff4500' }
      else if (pp.panic > 0.27)   { col = '#ffb800' }
      else                         { col = '#4da6ff' }

      ctx.beginPath(); ctx.arc(pp.x, pp.y, pp.r, 0, Math.PI*2)
      ctx.fillStyle = col
      if (pp.panic > 0.5) { ctx.shadowColor = col; ctx.shadowBlur = 3 }
      ctx.fill(); ctx.shadowBlur = 0
    })

    // Scale note
    if (SCALE > 1) {
      ctx.fillStyle = 'rgba(255,184,0,0.6)'; ctx.font = '8px Share Tech Mono'
      ctx.fillText(`1 DOT = ${SCALE} PEOPLE`, margin+4, H-margin+14)
    }

    setStats({ avgPanic: particles.length ? totalPanic/particles.length : 0, exitPressure, count: particles.length })
  }, [params, panicLevel, SCALE])

  useEffect(() => {
    if (!running) return
    const loop = () => { draw(); animRef.current = requestAnimationFrame(loop) }
    animRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(animRef.current)
  }, [running, draw])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width  = canvas.parentElement.offsetWidth || 900
    canvas.height = 500
    buildParticles()
  }, [])

  const LEVEL_COLOR = { CRITICAL:'#ff2244', HIGH:'#ff4500', MODERATE:'#ffb800', LOW:'#4da6ff', MINIMAL:'#00d68f' }
  const avgPct    = Math.round(stats.avgPanic * 100)
  const statusLvl = avgPct > 70 ? 'CRITICAL' : avgPct > 45 ? 'HIGH' : avgPct > 20 ? 'MODERATE' : 'LOW'
  const routes    = aiRoutesRef.current

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-widest">🎬 CROWD SIMULATION</h1>
          <p className="font-mono text-xs mt-1" style={{ color: '#555568' }}>
            AI splits crowd across {params.exits} exits · Each color = one route · Confused dots (orange) = no route assigned
          </p>
        </div>
        <button onClick={() => fetchAiRoutes()} disabled={loadingRoute}
          className="px-4 py-2 font-mono text-sm tracking-wider"
          style={{
            background: loadingRoute ? '#252530' : 'rgba(0,214,143,0.15)',
            color: loadingRoute ? '#555568' : '#00d68f',
            border: `1px solid ${loadingRoute ? '#252530' : 'rgba(0,214,143,0.4)'}`,
            cursor: loadingRoute ? 'not-allowed' : 'pointer',
          }}>
          {loadingRoute ? '⏳ AI COMPUTING ROUTES...' : '🧠 GET AI SAFE ROUTES'}
        </button>
      </div>

      {/* Route legend */}
      {routes.length > 0 && (
        <div className="mb-3 p-3 flex flex-wrap gap-3 items-center"
          style={{ background: '#141418', border: '1px solid #252530' }}>
          <span className="font-mono text-xs" style={{ color: '#555568' }}>ROUTES:</span>
          {routes.map((rt, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: rt.color }} />
              <span className="font-mono text-xs" style={{ color: rt.color }}>
                {rt.label} ({rt.percent}%) — {rt.zone}
              </span>
            </div>
          ))}
          <div className="flex items-center gap-1.5 ml-2">
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff4500' }} />
            <span className="font-mono text-xs" style={{ color: '#555568' }}>Confused / no route</span>
          </div>
        </div>
      )}

      {/* Stats strip */}
      <div className="grid grid-cols-4 gap-2 mb-3">
        {[
          { label: 'PEOPLE IN SIM', value: `${stats.count.toLocaleString()}${SCALE>1?` (×${SCALE})`:''}` },
          { label: 'AVG PANIC',     value: `${avgPct}%`, color: LEVEL_COLOR[statusLvl] },
          { label: 'EXIT PRESSURE', value: `${stats.exitPressure} near exits` },
          { label: 'AI ROUTES',     value: routes.length > 0 ? `${routes.length} active` : 'None yet', color: routes.length > 0 ? '#00d68f' : '#555568' },
        ].map(s => (
          <div key={s.label} className="px-3 py-2" style={{ background: '#141418', border: '1px solid #252530' }}>
            <div className="font-mono text-xs mb-1" style={{ color: '#555568' }}>{s.label}</div>
            <div className="font-mono text-sm" style={{ color: s.color || '#e6e6f0' }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Canvas */}
      <div className="relative mb-3" style={{ background: '#0c0c10', border: '1px solid #252530' }}>
        <canvas ref={canvasRef} style={{ width: '100%', display: 'block' }} />
      </div>

      {/* Controls */}
      <div className="flex gap-3 items-center flex-wrap">
        <button onClick={() => { buildParticles(); setRunning(true) }}
          style={{ background: '#00d68f', color: '#000', border: 'none', cursor: 'pointer', padding: '8px 16px', fontFamily: 'Share Tech Mono', fontSize: 12 }}>
          ▶ PLAY
        </button>
        <button onClick={() => setRunning(false)}
          style={{ background: '#141418', border: '1px solid #252530', color: '#e6e6f0', cursor: 'pointer', padding: '8px 16px', fontFamily: 'Share Tech Mono', fontSize: 12 }}>
          ⏸ PAUSE
        </button>
        <button onClick={() => { setPanicLevel(0); aiRoutesRef.current = []; setAiGuidance(null); buildParticles() }}
          style={{ background: '#141418', border: '1px solid #252530', color: '#e6e6f0', cursor: 'pointer', padding: '8px 16px', fontFamily: 'Share Tech Mono', fontSize: 12 }}>
          ↺ RESET
        </button>
        <div className="flex items-center gap-3 flex-1">
          <span className="font-mono text-xs whitespace-nowrap" style={{ color: '#555568' }}>
            PANIC: {Math.round(panicLevel*100)}%
          </span>
          <input type="range" min={0} max={1} step={0.01} value={panicLevel}
            onChange={e => setPanicLevel(parseFloat(e.target.value))} className="flex-1" />
        </div>
      </div>

      {/* Broadcast message from AI */}
      {aiGuidance?.broadcastMessage && (
        <div className="mt-3 p-4" style={{ background: 'rgba(0,214,143,0.05)', border: '1px solid rgba(0,214,143,0.2)' }}>
          <div className="font-mono text-xs mb-2" style={{ color: '#00d68f' }}>📢 AI BROADCAST — PLAY ON PA SYSTEM</div>
          <div className="text-sm italic mb-2" style={{ color: '#c0c0d4', lineHeight: 1.8 }}>
            "{aiGuidance.broadcastMessage}"
          </div>
          <div className="font-mono text-xs" style={{ color: '#555568' }}>
            {aiGuidance.crowdSplitStrategy}
          </div>
        </div>
      )}
    </div>
  )
}
