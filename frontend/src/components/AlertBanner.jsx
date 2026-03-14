import React from 'react'
import { useStore } from '../store/useStore'

export default function AlertBanner() {
  const { activeAlert, alertDismissed, dismissAlert } = useStore()

  if (!activeAlert || alertDismissed) return null

  const isEvacuate = activeAlert.shouldEvacuate
  const bg = isEvacuate ? 'rgba(255,34,68,0.12)' : 'rgba(255,69,0,0.1)'
  const border = isEvacuate ? '#ff2244' : '#ff4500'
  const title = isEvacuate ? '🚨 EVACUATE NOW' : '⚠️ SECURITY ALERT'

  return (
    <div className="fixed top-14 left-0 right-0 z-40 alert-flash animate-in"
      style={{ background: bg, borderBottom: `2px solid ${border}`, padding: '10px 16px' }}>
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs tracking-widest" style={{ color: border }}>{title}</span>
          <span className="font-mono text-xs text-gray-300">
            Risk Score: <strong style={{ color: border }}>{activeAlert.score}</strong> —
            Level: <strong style={{ color: border }}>{activeAlert.level}</strong>
          </span>
        </div>
        <div className="flex items-center gap-6 flex-wrap">
          {/* Emergency contacts */}
          <div className="flex gap-3">
            {activeAlert.emergencyContacts?.slice(0, 3).map(c => (
              <a key={c.number} href={`tel:${c.number}`}
                className="font-mono text-xs px-2 py-0.5 rounded transition-colors hover:bg-white hover:bg-opacity-10"
                style={{ color: '#00d68f', border: '1px solid #00d68f33' }}>
                📞 {c.name}: {c.number}
              </a>
            ))}
          </div>
          <button onClick={dismissAlert}
            className="font-mono text-xs px-3 py-1 transition-colors hover:bg-white hover:bg-opacity-10"
            style={{ border: '1px solid #333340', color: '#555568' }}>
            DISMISS
          </button>
        </div>
        {/* Multilang messages */}
        {activeAlert.messages && (
          <div className="w-full flex gap-3 overflow-x-auto pb-1 text-xs font-mono text-gray-400 flex-wrap">
            {Object.entries(activeAlert.messages).slice(0, 3).map(([lang, msg]) => (
              <div key={lang} className="flex-shrink-0 max-w-xs truncate"
                style={{ borderLeft: `2px solid ${border}33`, paddingLeft: '8px' }}>
                {msg}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
