import React, { useState } from 'react'

const CHECKLIST = [
  {
    phase: 'PRE-EVENT PLANNING',
    color: '#4da6ff',
    items: [
      { id: 'pe1', text: 'Conduct venue capacity assessment and mark maximum occupancy' },
      { id: 'pe2', text: 'Identify and map all exits, emergency routes, and assembly points' },
      { id: 'pe3', text: 'Calculate minimum security personnel ratio (1:50 recommended)' },
      { id: 'pe4', text: 'Establish communication channels: radio, PA system, social media' },
      { id: 'pe5', text: 'Coordinate with local police, fire brigade, and ambulance services' },
      { id: 'pe6', text: 'Deploy crowd management technology: cameras, counters, barriers' },
      { id: 'pe7', text: 'Create emergency response plan with trigger thresholds' },
      { id: 'pe8', text: 'Brief all staff on emergency protocols and evacuation procedures' },
    ]
  },
  {
    phase: 'DURING EVENT — MONITORING',
    color: '#ffb800',
    items: [
      { id: 'de1', text: 'Monitor crowd density continuously — alert at 4+ p/m²' },
      { id: 'de2', text: 'Maintain crowd flow records at all entry/exit checkpoints' },
      { id: 'de3', text: 'Watch for crowd compression and panic indicators' },
      { id: 'de4', text: 'Ensure exits remain unobstructed at all times' },
      { id: 'de5', text: 'Monitor weather — heat stress above 35°C requires action' },
      { id: 'de6', text: 'Track social media for crowd behavior signals' },
      { id: 'de7', text: 'Regular radio check-ins with all security posts every 15 min' },
      { id: 'de8', text: 'Medical team on standby with clear access routes' },
    ]
  },
  {
    phase: 'CRITICAL RESPONSE — HIGH RISK',
    color: '#ff4500',
    items: [
      { id: 'cr1', text: 'Halt entry — stop all gate admissions immediately' },
      { id: 'cr2', text: 'Activate crowd control barriers to separate dense zones' },
      { id: 'cr3', text: 'Broadcast calm announcements via PA system' },
      { id: 'cr4', text: 'Deploy additional security to bottleneck points' },
      { id: 'cr5', text: 'Open all emergency exits — clear 5m around each exit' },
      { id: 'cr6', text: 'Notify police control room and request backup' },
      { id: 'cr7', text: 'Alert hospitals and ambulance services' },
      { id: 'cr8', text: 'Document all actions with timestamp' },
    ]
  },
  {
    phase: 'EVACUATION — CRITICAL',
    color: '#ff2244',
    items: [
      { id: 'ev1', text: 'Declare emergency — activate full evacuation plan' },
      { id: 'ev2', text: 'Direct crowd to ALL exits simultaneously to distribute load' },
      { id: 'ev3', text: 'Do NOT allow running — PA: "Walk calmly to nearest exit"' },
      { id: 'ev4', text: 'Station staff at all exits to guide crowd flow' },
      { id: 'ev5', text: 'Call 112 (Emergency), 108 (Ambulance), 101 (Fire)' },
      { id: 'ev6', text: 'Establish medical triage zone at safe assembly point' },
      { id: 'ev7', text: 'Account for all VIPs, differently-abled persons, elderly' },
      { id: 'ev8', text: 'Post-event: document all actions for official report' },
    ]
  }
]

export default function ChecklistPage() {
  const [checked, setChecked] = useState({})

  const toggle = (id) => setChecked(prev => ({ ...prev, [id]: !prev[id] }))

  const totalItems = CHECKLIST.reduce((s, p) => s + p.items.length, 0)
  const totalChecked = Object.values(checked).filter(Boolean).length
  const pct = Math.round((totalChecked / totalItems) * 100)

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-widest">✅ SAFETY CHECKLIST</h1>
          <p className="font-mono text-xs mt-1" style={{ color: '#555568' }}>
            {totalItems} items across {CHECKLIST.length} phases
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="font-display text-3xl" style={{ color: pct >= 80 ? '#00d68f' : pct >= 50 ? '#ffb800' : '#ff4500' }}>{pct}%</div>
            <div className="font-mono text-xs" style={{ color: '#555568' }}>{totalChecked}/{totalItems} complete</div>
          </div>
          <button onClick={() => setChecked({})}
            className="px-3 py-1.5 font-mono text-xs"
            style={{ background: '#141418', border: '1px solid #252530', color: '#555568', cursor: 'pointer' }}>
            RESET
          </button>
        </div>
      </div>

      {/* Progress */}
      <div className="h-2 mb-6" style={{ background: '#252530' }}>
        <div className="h-full transition-all"
          style={{ width: `${pct}%`, background: pct >= 80 ? '#00d68f' : pct >= 50 ? '#ffb800' : '#ff4500' }} />
      </div>

      <div className="space-y-4">
        {CHECKLIST.map((phase) => {
          const phaseChecked = phase.items.filter(i => checked[i.id]).length
          return (
            <div key={phase.phase} style={{ background: '#141418', border: `1px solid ${phase.color}22` }}>
              <div className="flex items-center justify-between px-4 py-3"
                style={{ borderBottom: `1px solid ${phase.color}22`, background: `${phase.color}08` }}>
                <div className="font-mono text-xs tracking-widest" style={{ color: phase.color }}>
                  {phase.phase}
                </div>
                <div className="font-mono text-xs" style={{ color: '#555568' }}>
                  {phaseChecked}/{phase.items.length}
                </div>
              </div>
              <div className="p-3 space-y-1">
                {phase.items.map(item => (
                  <div key={item.id}
                    onClick={() => toggle(item.id)}
                    className="flex items-start gap-3 p-2 cursor-pointer transition-all hover:bg-white hover:bg-opacity-5"
                    style={{ opacity: checked[item.id] ? 0.6 : 1 }}>
                    <div className="flex-shrink-0 mt-0.5 w-4 h-4 flex items-center justify-center"
                      style={{ border: `1px solid ${checked[item.id] ? '#00d68f' : '#333340'}`, background: checked[item.id] ? '#00d68f' : 'transparent', borderRadius: '2px' }}>
                      {checked[item.id] && <span style={{ fontSize: 10, color: '#000' }}>✓</span>}
                    </div>
                    <span className="text-sm" style={{ color: checked[item.id] ? '#555568' : '#a0a0b8', textDecoration: checked[item.id] ? 'line-through' : 'none' }}>
                      {item.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
