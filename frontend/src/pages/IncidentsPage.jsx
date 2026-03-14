import React, { useState } from 'react'

const INCIDENTS = [
  { year: 2021, title: 'Astroworld Festival', location: 'Houston, USA', deaths: 10, injured: 300, type: 'concert', severity: 'critical', detail: 'Travis Scott concert crowd crush during surge. 10 killed in preventable crush at sold-out event.' },
  { year: 2021, title: 'Meron Pilgrimage', location: 'Mount Meron, Israel', deaths: 45, injured: 150, type: 'religious', severity: 'critical', detail: '45 killed in Lag B\'Omer pilgrimage crush. Overcrowded narrow passageway collapse.' },
  { year: 2022, title: 'Itaewon Halloween', location: 'Seoul, South Korea', deaths: 159, injured: 196, type: 'street', severity: 'critical', detail: '159 dead in Halloween crowd crush in narrow alley. No crowd management in place.' },
  { year: 2023, title: 'Sangli Temple Stampede', location: 'Maharashtra, India', deaths: 11, injured: 40, type: 'religious', severity: 'high', detail: 'Crowd surge during temple festival. Single entry point caused fatal bottleneck.' },
  { year: 2024, title: 'Hathras Satsang', location: 'Uttar Pradesh, India', deaths: 121, injured: 250, type: 'religious', severity: 'critical', detail: 'Religious gathering of 250,000. Crowd 5x over capacity. 121 killed in stampede.' },
  { year: 2015, title: 'Hajj Stampede', location: 'Mina, Saudi Arabia', deaths: 2411, injured: 934, type: 'religious', severity: 'critical', detail: 'Worst Hajj disaster. Two large groups collided in narrow passageway at Mina.' },
  { year: 2010, title: 'Duisburg Love Parade', location: 'Germany', deaths: 21, injured: 651, type: 'concert', severity: 'critical', detail: 'Crowd crush in tunnel. Single entry/exit. Mass panic triggered fatal compression.' },
  { year: 1989, title: 'Hillsborough Disaster', location: 'Sheffield, UK', deaths: 97, injured: 766, type: 'sports', severity: 'critical', detail: 'Football match overcrowding. Police error caused crush. Led to modern crowd safety standards.' },
  { year: 2013, title: 'Madhya Pradesh Bridge', location: 'Madhya Pradesh, India', deaths: 115, injured: 100, type: 'religious', severity: 'critical', detail: 'Rumour of bridge collapse triggered stampede during Navratri. 115 killed.' },
  { year: 2005, title: 'Mandhradevi Temple', location: 'Maharashtra, India', deaths: 340, injured: 200, type: 'religious', severity: 'critical', detail: 'Pilgrimage in narrow mountain path. 340 killed in crush and fall.' },
  { year: 2008, title: 'Jodhpur Temple', location: 'Rajasthan, India', deaths: 249, injured: 400, type: 'religious', severity: 'critical', detail: 'Crowd surge at Chamunda Mata temple. Narrow exit corridors. 249 killed.' },
  { year: 2013, title: 'Allahabad Kumbh', location: 'Prayagraj, India', deaths: 36, injured: 39, type: 'religious', severity: 'high', detail: 'Stampede at Allahabad railway station during Kumbh Mela. 36 dead.' },
]

const FILTERS = ['all','religious','concert','sports','street']

export default function IncidentsPage() {
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState(null)

  const filtered = INCIDENTS.filter(i => filter === 'all' || i.type === filter)
    .sort((a, b) => b.deaths - a.deaths)

  const SEVERITY_COLOR = { critical: '#ff2244', high: '#ff4500', moderate: '#ffb800' }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-widest">📋 INCIDENT DATABASE</h1>
          <p className="font-mono text-xs mt-1" style={{ color: '#555568' }}>
            {INCIDENTS.length} documented stampede incidents · Sorted by casualties
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {FILTERS.map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className="px-3 py-1.5 font-mono text-xs tracking-wider capitalize"
              style={{
                background: filter === f ? 'rgba(255,69,0,0.12)' : '#141418',
                border: `1px solid ${filter === f ? 'rgba(255,69,0,0.4)' : '#252530'}`,
                color: filter === f ? '#ff4500' : '#555568',
                cursor: 'pointer',
              }}>
              {f.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {filtered.map((inc, i) => {
          const isOpen = expanded === i
          const color = SEVERITY_COLOR[inc.severity] || '#ff4500'
          return (
            <div key={i} onClick={() => setExpanded(isOpen ? null : i)}
              className="cursor-pointer transition-all"
              style={{ background: '#141418', border: `1px solid ${isOpen ? color+'44' : '#252530'}` }}>
              <div className="flex items-center gap-4 p-4">
                <div style={{ width: 3, height: 40, background: color, flexShrink: 0, borderRadius: 2 }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs" style={{ color: '#555568' }}>{inc.year}</span>
                    <span className="font-mono text-xs px-1.5 py-0.5"
                      style={{ background: `${color}15`, color, border: `1px solid ${color}33` }}>
                      {inc.type.toUpperCase()}
                    </span>
                  </div>
                  <div className="font-mono text-sm mb-0.5" style={{ color: '#e6e6f0' }}>{inc.title}</div>
                  <div className="font-mono text-xs" style={{ color: '#555568' }}>📍 {inc.location}</div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-display text-2xl" style={{ color }}>{inc.deaths.toLocaleString()}</div>
                  <div className="font-mono text-xs" style={{ color: '#555568' }}>deaths</div>
                </div>
                <div className="font-mono text-xs" style={{ color: '#333340' }}>{isOpen ? '▲' : '▼'}</div>
              </div>
              {isOpen && (
                <div className="px-4 pb-4 pt-0 font-mono text-xs leading-relaxed animate-in"
                  style={{ color: '#a0a0b8', borderTop: '1px solid #1a1a20' }}>
                  <div className="flex gap-6 mb-2 mt-3">
                    <span>☠ {inc.deaths.toLocaleString()} killed</span>
                    <span>🤕 {inc.injured.toLocaleString()} injured</span>
                  </div>
                  {inc.detail}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
