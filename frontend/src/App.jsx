import React from 'react'
import { Toaster } from 'react-hot-toast'
import { useStore } from './store/useStore'
import TopNav from './components/TopNav'
import AlertBanner from './components/AlertBanner'
import AnalyzerPage from './pages/AnalyzerPage'
import SimulationPage from './pages/SimulationPage'
import AIAdvisorPage from './pages/AIAdvisorPage'
import CrowdManagerPage from './pages/CrowdManagerPage'
import LayoutOptimizerPage from './pages/LayoutOptimizerPage'
import ChartsPage from './pages/ChartsPage'
import IncidentsPage from './pages/IncidentsPage'
import ChecklistPage from './pages/ChecklistPage'

const TABS = [
  { id: 'analyzer',      label: '⚡ ANALYZER' },
  { id: 'simulation',    label: '🎬 SIMULATION' },
  { id: 'crowd-manager', label: '🧠 AI CROWD MANAGER' },
  { id: 'ai-advisor',    label: '🤖 AI ADVISOR' },
  { id: 'optimizer',     label: '🔧 OPTIMIZER' },
  { id: 'charts',        label: '📊 CHARTS' },
  { id: 'incidents',     label: '📋 INCIDENTS' },
  { id: 'checklist',     label: '✅ CHECKLIST' },
]

export default function App() {
  const { activeTab, setActiveTab } = useStore()

  return (
    <div className="relative min-h-screen">
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#141418', color: '#e6e6f0', border: '1px solid #252530', fontFamily: 'Share Tech Mono' },
          error:   { style: { borderColor: '#ff2244' } },
          success: { style: { borderColor: '#00d68f' } },
        }}
      />
      <TopNav tabs={TABS} activeTab={activeTab} onTabChange={setActiveTab} />
      <AlertBanner />
      <main className="relative z-10 px-4 pb-8" style={{ paddingTop: '80px' }}>
        {activeTab === 'analyzer'      && <AnalyzerPage />}
        {activeTab === 'simulation'    && <SimulationPage />}
        {activeTab === 'crowd-manager' && <CrowdManagerPage />}
        {activeTab === 'ai-advisor'    && <AIAdvisorPage />}
        {activeTab === 'optimizer'     && <LayoutOptimizerPage />}
        {activeTab === 'charts'        && <ChartsPage />}
        {activeTab === 'incidents'     && <IncidentsPage />}
        {activeTab === 'checklist'     && <ChecklistPage />}
      </main>
    </div>
  )
}
