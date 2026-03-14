# 🚨 Stampede Risk Platform v2.0

A **Hybrid AI Crowd Safety Platform** — fully open, **100% free APIs only**.

---

## 🆓 Free APIs Used

| API | Purpose | Free Tier | Get Key |
|-----|---------|-----------|---------|
| **Google Gemini 1.5 Flash** | AI Advisor, Incident Reports | 15 req/min, 1M tokens/day, **no credit card** | [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) |
| **Open-Meteo** | Live weather for Indian cities | Unlimited, no key needed | Built-in |
| **Roboflow** | Image crowd density detection | Free account | [roboflow.com](https://roboflow.com) |

> ✅ Risk Analysis (Rule Engine + ML) works **100% offline** — no API key required.
> ✅ Multilingual alerts, Layout Optimizer, Simulation — all work **without any API key**.
> ✅ Only AI Advisor and Incident Report need the free Gemini key.

---

## 🚀 Quick Start

### 1. Install

```bash
cd backend  && npm install
cd ../frontend && npm install
```

### 2. Get Free Gemini Key (takes 30 seconds)

1. Go to **https://aistudio.google.com/app/apikey**
2. Sign in with Google
3. Click **Create API Key**
4. Copy the key

### 3. Configure

```bash
cd backend
cp .env.example .env
# Edit .env and set: GEMINI_API_KEY=your_key_here
```

### 4. Run

```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

Open **http://localhost:5173**

---

## 📁 Project Structure

```
stampede-platform/
├── backend/
│   ├── ai/advisorService.js      # Gemini AI advisor (free)
│   ├── ml/riskModel.js           # Gradient Boosting ML (no deps, pure JS)
│   ├── ml/dataset.json           # 50-record training data
│   ├── vision/densityDetection.js# Roboflow + heuristic fallback
│   ├── routes/                   # 6 API route files
│   ├── .env.example
│   └── server.js
└── frontend/src/
    ├── components/               # AlertBanner, ParameterPanel, RiskGauge, TopNav
    ├── hooks/useRiskAnalysis.js  # Analysis + AI advice hook
    ├── pages/                    # 9 page components
    ├── store/useStore.js         # Zustand — single source of truth
    └── utils/api.js              # Axios API client
```

---

## 📡 API Endpoints

| Method | Endpoint | AI Key Needed? |
|--------|----------|----------------|
| POST | `/api/risk/analyze` | ❌ No |
| POST | `/api/ml/predict` | ❌ No |
| POST | `/api/ai/advice` | ✅ Gemini (free) |
| POST | `/api/ai/optimize-layout` | ❌ No |
| POST | `/api/ai/generate-alert` | ❌ No |
| POST | `/api/ai/incident-report` | ✅ Gemini (free) |
| POST | `/api/vision/detect-density` | ⚪ Roboflow optional |
| POST | `/api/alerts/check` | ❌ No |
| GET  | `/api/health` | ❌ No |

---

## 🎯 Key Features

### ✅ Single Source of Truth — Parameters
All sliders/toggles update a shared Zustand store. Simulation, Heatmap, and Analyzer all read the same values. Change density → simulation updates instantly.

### ✅ Hybrid Risk Score
```
Final Score = 0.5 × Rule-Based + 0.5 × ML (Gradient Boosting)
```
The ML model trains automatically on startup from `dataset.json` — pure JS, no Python, no sklearn.

### ✅ Pre-Stampede Alert System
- Score ≥ 60 → Warning banner with multilingual messages (EN/HI/TA/TE/MR)
- Score ≥ 85 → Full evacuation protocol with emergency numbers
- Alert fires automatically after every analysis

### ✅ Venue Blueprints in Simulation
Each event type renders a different venue:
- Cricket Stadium → oval with field
- Concert → stage at bottom
- Parade → corridor with direction arrows
- Religious gathering → open ground with ghats
- Political Rally → rectangular with VIP zone

### ✅ Heatmap Auto-Fill
The heatmap grid layout changes per event type (Stadium 12×8, Parade 18×4, Temple 8×12, etc.)
and auto-fills from your density + capacity parameters.

---

## 🇮🇳 India-Specific Features

- Event presets: Kumbh Mela, Temple Festival, IPL, Ganesh Chaturthi, Political Rally, Diwali Mela
- Emergency contacts: 112, 108, 100, 101, 1091, 1078, 1077
- Multilingual alerts: English, Hindi, Tamil, Telugu, Marathi
- Live weather: Open-Meteo for Delhi, Mumbai, Varanasi, Prayagraj, Tirupati, Hyderabad + more
- Historical incidents DB: 12 Indian stampede events with analysis

---

## 🛠 Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite 5 + TailwindCSS |
| State | Zustand |
| Charts | Chart.js 4 |
| Simulation | HTML5 Canvas |
| Backend | Node.js + Express |
| ML | Pure JS Gradient Boosting |
| AI | Google Gemini 1.5 Flash (free) |
| CV | Roboflow (free) |
| Weather | Open-Meteo (free, no key) |

---

## 🔧 Troubleshooting

| Problem | Fix |
|---------|-----|
| AI Advisor says "not configured" | Add `GEMINI_API_KEY` to `backend/.env` |
| Image detection shows "Heuristic" | Add `ROBOFLOW_API_KEY` to `backend/.env` |
| Backend won't start | Run `cd backend && npm install` |
| Frontend blank | Run `cd frontend && npm install` |
| Risk score not updating | By design — click Analyze after changing params |
