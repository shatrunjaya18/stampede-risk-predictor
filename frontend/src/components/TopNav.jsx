import React from 'react'
import { useStore } from '../store/useStore'

export default function TopNav({ tabs, activeTab, onTabChange }) {
  const { riskResult } = useStore()

  const levelColor = {
    CRITICAL: '#ff2244', HIGH: '#ff4500', MODERATE: '#ffb800',
    LOW: '#4da6ff', MINIMAL: '#00d68f',
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 h-14"
      style={{ background: 'rgba(8,8,9,0.95)', borderBottom: '1px solid #252530', backdropFilter: 'blur(8px)' }}>

      {/* Logo */}
      <div className="flex items-center gap-3 flex-shrink-0">
        <div className="text-lg font-display tracking-widest text-white">
          STAMPEDE<span className="text-accent"> RISK</span>
        </div>
        {riskResult && (
          <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 text-xs font-mono"
            style={{
              border: `1px solid ${levelColor[riskResult.level]}33`,
              color: levelColor[riskResult.level],
              background: `${levelColor[riskResult.level]}11`,
            }}>
            {riskResult.level} · {riskResult.hybridScore}
          </div>
        )}
      </div>

      {/* Tabs — scrollable */}
      <div className="flex-1 overflow-x-auto mx-4">
        <div className="flex gap-1 min-w-max">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className="px-3 py-1.5 text-xs font-mono tracking-wider whitespace-nowrap transition-all duration-150"
              style={{
                color:           activeTab === tab.id ? '#ff4500' : '#555568',
                background:      'transparent',
                border:          'none',
                borderBottom:    activeTab === tab.id ? '2px solid #ff4500' : '2px solid transparent',
                cursor:          'pointer',
              }}>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Status */}
      <div className="text-xs font-mono text-muted flex-shrink-0 hidden md:block">AI ONLINE</div>
    </nav>
  )
}
