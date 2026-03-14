import React, { useState, useRef } from 'react'
import { detectDensity } from '../utils/api'
import { useStore } from '../store/useStore'
import toast from 'react-hot-toast'

const LEVEL_COLOR = { CRITICAL:'#ff2244', HIGH:'#ff4500', MODERATE:'#ffb800', LOW:'#4da6ff', MINIMAL:'#00d68f' }

export default function DensityDetectionPage() {
  const { setParam } = useStore()
  const fileRef = useRef()
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [dragging, setDragging] = useState(false)

  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) {
      toast.error('Please upload an image file'); return
    }
    const reader = new FileReader()
    reader.onload = e => setPreview(e.target.result)
    reader.readAsDataURL(file)
    analyzeFile(file)
  }

  const analyzeFile = async (file) => {
    setLoading(true); setResult(null)
    try {
      const fd = new FormData(); fd.append('image', file)
      const res = await detectDensity(fd)
      setResult(res)
      toast.success(`Detected ${res.detectedPeople?.toLocaleString()} people`)
    } catch (err) {
      toast.error('Detection failed: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const syncToAnalyzer = () => {
    if (!result) return
    setParam('density', Math.min(10, Math.max(0.5, result.density || 3)))
    toast.success('Density synced to Analyzer!')
  }

  const levelColor = result ? (LEVEL_COLOR[result.level] || '#ff4500') : null

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-4">
        <h1 className="font-display text-3xl tracking-widest">📷 CROWD DETECTION</h1>
        <p className="font-mono text-xs mt-1" style={{ color: '#555568' }}>
          Upload crowd image → AI detects people and estimates density
        </p>
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>
        {/* Upload */}
        <div className="space-y-3">
          <div
            className="relative flex flex-col items-center justify-center p-8 cursor-pointer transition-all"
            style={{
              background: dragging ? 'rgba(255,69,0,0.08)' : '#141418',
              border: `2px dashed ${dragging ? '#ff4500' : '#252530'}`,
              minHeight: '200px',
            }}
            onClick={() => fileRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]) }}>
            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={e => handleFile(e.target.files[0])} />
            <div className="text-4xl mb-3">📷</div>
            <div className="font-mono text-xs tracking-wider mb-1" style={{ color: '#555568' }}>DROP IMAGE OR CLICK TO UPLOAD</div>
            <div className="font-mono text-xs" style={{ color: '#333340' }}>JPG, PNG, WEBP · Max 10MB</div>
          </div>

          {preview && (
            <div className="relative" style={{ background: '#141418', border: '1px solid #252530' }}>
              <img src={preview} alt="Preview" className="w-full object-cover" style={{ maxHeight: '280px' }} />
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center"
                  style={{ background: 'rgba(8,8,9,0.8)' }}>
                  <div className="font-mono text-sm animate-pulse" style={{ color: '#ff4500' }}>
                    🔍 DETECTING PEOPLE...
                  </div>
                </div>
              )}
              {result && (
                <div className="absolute top-2 left-2 px-2 py-1 font-mono text-xs"
                  style={{ background: `${levelColor}22`, border: `1px solid ${levelColor}44`, color: levelColor }}>
                  {result.detectedPeople?.toLocaleString()} PEOPLE · {result.level}
                </div>
              )}
            </div>
          )}

          <div className="font-mono text-xs p-3" style={{ background: '#0f0f12', border: '1px solid #1a1a20', color: '#333340' }}>
            💡 Uses Roboflow CV API for detection. Configure ROBOFLOW_API_KEY in backend .env for accurate results.
            Heuristic fallback is used if no API key is set.
          </div>
        </div>

        {/* Results */}
        <div className="space-y-3">
          {!result && !loading && (
            <div className="p-12 text-center" style={{ background: '#141418', border: '1px solid #252530' }}>
              <div className="font-display text-3xl mb-2" style={{ color: '#252530' }}>AWAITING IMAGE</div>
              <div className="font-mono text-xs" style={{ color: '#333340' }}>Upload a crowd photo to analyze</div>
            </div>
          )}

          {loading && (
            <div className="p-12 text-center" style={{ background: '#141418', border: '1px solid #252530' }}>
              <div className="font-mono text-sm animate-pulse" style={{ color: '#4da6ff' }}>
                🤖 AI analyzing image...
              </div>
            </div>
          )}

          {result && !loading && (
            <>
              <div className="p-4" style={{ background: '#141418', border: `1px solid ${levelColor}33` }}>
                <div className="font-mono text-xs mb-3" style={{ color: '#555568' }}>DETECTION RESULTS</div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  {[
                    { label: 'PEOPLE DETECTED', value: result.detectedPeople?.toLocaleString() || '—', color: levelColor },
                    { label: 'DENSITY', value: `${result.density || '—'} p/m²`, color: levelColor },
                    { label: 'RISK LEVEL', value: result.level || '—', color: levelColor },
                    { label: 'CONFIDENCE', value: result.confidence ? `${Math.round(result.confidence * 100)}%` : '—', color: '#e6e6f0' },
                  ].map(s => (
                    <div key={s.label} className="px-3 py-2" style={{ background: '#0f0f12', border: '1px solid #1a1a20' }}>
                      <div className="font-mono text-xs mb-0.5" style={{ color: '#555568' }}>{s.label}</div>
                      <div className="font-mono text-lg" style={{ color: s.color }}>{s.value}</div>
                    </div>
                  ))}
                </div>

                {/* Risk bar */}
                <div className="h-2 mb-3" style={{ background: '#252530' }}>
                  <div className="h-full transition-all"
                    style={{ width: `${result.riskScore || 0}%`, background: levelColor, boxShadow: `0 0 6px ${levelColor}` }} />
                </div>

                <div className="font-mono text-xs mb-3" style={{ color: '#555568' }}>
                  ANALYSIS SOURCE: <span style={{ color: '#e6e6f0' }}>
                    {result.analysisSource === 'roboflow' ? '✅ Roboflow CV API' : '⚠ Heuristic Estimate'}
                  </span>
                </div>

                <button onClick={syncToAnalyzer}
                  className="w-full py-2 font-mono text-xs tracking-wider"
                  style={{ background: '#0f0f12', border: '1px solid #4da6ff33', color: '#4da6ff', cursor: 'pointer' }}>
                  → SYNC DENSITY TO ANALYZER
                </button>
              </div>

              {/* Recommendations */}
              {result.recommendations?.length > 0 && (
                <div className="p-4" style={{ background: '#141418', border: '1px solid #252530' }}>
                  <div className="font-mono text-xs mb-2" style={{ color: '#555568' }}>RECOMMENDATIONS</div>
                  <div className="space-y-1">
                    {result.recommendations.map((r, i) => (
                      <div key={i} className="flex gap-2 text-xs" style={{ color: '#a0a0b8' }}>
                        <span style={{ color: '#ff4500' }}>→</span><span>{r}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Bounding boxes info */}
              {result.boundingBoxes?.length > 0 && (
                <div className="p-3 font-mono text-xs" style={{ background: '#0f0f12', border: '1px solid #1a1a20', color: '#555568' }}>
                  {result.boundingBoxes.length} detections · Area: {result.areaM2} m²
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
