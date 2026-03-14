// ChartsPage.jsx
import React, { useEffect, useRef } from 'react'
import { Chart, registerables } from 'chart.js'
import { useStore } from '../store/useStore'
Chart.register(...registerables)

const CHART_DEFAULTS = {
  responsive: true,
  plugins: { legend: { labels: { color: '#555568', font: { family: 'Share Tech Mono', size: 10 } } } },
  scales: {
    x: { ticks: { color: '#555568', font: { family: 'Share Tech Mono', size: 9 } }, grid: { color: '#1a1a20' } },
    y: { ticks: { color: '#555568', font: { family: 'Share Tech Mono', size: 9 } }, grid: { color: '#1a1a20' } },
  },
}

function ChartBox({ id, title, children }) {
  return (
    <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
      <div className="font-mono text-xs tracking-widest mb-3" style={{ color: '#555568' }}>{title}</div>
      {children}
    </div>
  )
}

export function ChartsPage() {
  const { riskResult, params } = useStore()
  const charts = useRef({})

  useEffect(() => {
    const makeChart = (id, config) => {
      const el = document.getElementById(id)
      if (!el) return
      charts.current[id]?.destroy()
      charts.current[id] = new Chart(el, config)
    }

    makeChart('chart-historical', {
      type: 'bar',
      data: {
        labels: ['1970s','1980s','1990s','2000s','2010s','2020s'],
        datasets: [{ label: 'Deaths', data: [55,200,450,1800,2800,620], backgroundColor: 'rgba(255,69,0,0.4)', borderColor: '#ff4500', borderWidth: 1 }]
      },
      options: { ...CHART_DEFAULTS, plugins: { ...CHART_DEFAULTS.plugins, legend:{display:false} } }
    })

    makeChart('chart-types', {
      type: 'doughnut',
      data: {
        labels: ['Religious','Concert','Sports','Parade','Other'],
        datasets: [{ data: [52,24,14,7,3], backgroundColor: ['rgba(255,34,68,0.7)','rgba(255,69,0,0.7)','rgba(255,184,0,0.7)','rgba(77,166,255,0.7)','rgba(85,85,104,0.7)'], borderWidth: 1 }]
      },
      options: { responsive: true, plugins: { legend: { labels: { color: '#888', font: { family: 'Share Tech Mono', size: 9 } } } } }
    })

    makeChart('chart-density-risk', {
      type: 'line',
      data: {
        labels: ['1','2','3','4','5','6','7','8','9','10'],
        datasets: [
          { label: 'Rule Score', data: [5,10,20,32,46,60,72,82,90,95], borderColor: '#4da6ff', tension: 0.4, fill: false },
          { label: 'ML Score',   data: [3,8,18,30,44,58,70,80,88,94],  borderColor: '#ff4500', tension: 0.4, fill: false },
          riskResult && { label: 'Your Event', data: Array(10).fill(null).map((_,i)=>i+1===Math.round(params.density)?riskResult.hybridScore:null), borderColor: '#ff2244', pointRadius: 8, pointBackgroundColor: '#ff2244' },
        ].filter(Boolean)
      },
      options: { ...CHART_DEFAULTS }
    })

    makeChart('chart-seasonal', {
      type: 'bar',
      data: {
        labels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
        datasets: [{ label: 'Incidents', data: [8,6,12,10,7,5,4,9,11,15,18,22], backgroundColor: 'rgba(255,184,0,0.4)', borderColor: '#ffb800', borderWidth: 1 }]
      },
      options: { ...CHART_DEFAULTS, plugins: { ...CHART_DEFAULTS.plugins, legend:{display:false} } }
    })

    return () => Object.values(charts.current).forEach(c => c?.destroy())
  }, [riskResult, params.density])

  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="font-display text-3xl tracking-widest mb-4">📊 ANALYTICS CHARTS</h1>
      <div className="grid grid-cols-2 gap-4">
        <ChartBox id="c1" title="HISTORICAL STAMPEDE DEATHS BY DECADE">
          <canvas id="chart-historical" height="200" />
        </ChartBox>
        <ChartBox id="c2" title="INCIDENTS BY EVENT TYPE">
          <canvas id="chart-types" height="200" />
        </ChartBox>
        <ChartBox id="c3" title="DENSITY vs RISK SCORE (Rule & ML)">
          <canvas id="chart-density-risk" height="200" />
        </ChartBox>
        <ChartBox id="c4" title="INCIDENT SEASONALITY (Monthly)">
          <canvas id="chart-seasonal" height="200" />
        </ChartBox>
      </div>
    </div>
  )
}

export default ChartsPage
