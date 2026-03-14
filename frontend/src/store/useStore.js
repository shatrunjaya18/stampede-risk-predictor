import { create } from 'zustand'

export const useStore = create((set, get) => ({
  // ── Parameters (single source of truth) ─────────────────────
  params: {
    density: 3.0,
    attendance: 10000,
    capacity: 85,
    exits: 8,
    security: 50,
    eventType: 'sports_match',
    crowdType: 'mixed_general',
    temperature: 28,
    // Risk factor toggles
    bottleneck: false,
    surge: false,
    narrow: false,
    alcohol: false,
    night: false,
    rain: false,
    poorComms: false,
    elevated: false,
    unplanned: false,
    vip: false,
    singleEntry: false,
    evacuation: false,
  },

  // ── Risk Results ─────────────────────────────────────────────
  riskResult: null,
  riskLoading: false,
  riskError: null,

  // ── AI Advice ────────────────────────────────────────────────
  aiAdvice: null,
  aiLoading: false,

  // ── Active Alert ─────────────────────────────────────────────
  activeAlert: null,
  alertDismissed: false,

  // ── Layout Optimizer ─────────────────────────────────────────
  optimizerResult: null,
  optimizerLoading: false,

  // ── Active Tab ───────────────────────────────────────────────
  activeTab: 'analyzer',

  // ── Actions ──────────────────────────────────────────────────
  setParam: (key, value) => set(state => ({
    params: { ...state.params, [key]: value },
    riskResult: null, // clear stale result on param change
    activeAlert: null,
  })),

  setParams: (updates) => set(state => ({
    params: { ...state.params, ...updates },
    riskResult: null,
    activeAlert: null,
  })),

  setActiveTab: (tab) => set({ activeTab: tab }),

  setRiskResult: (result) => set({ riskResult: result, riskError: null }),
  setRiskLoading: (v) => set({ riskLoading: v }),
  setRiskError: (e) => set({ riskError: e, riskLoading: false }),

  setAiAdvice: (advice) => set({ aiAdvice: advice }),
  setAiLoading: (v) => set({ aiLoading: v }),

  setActiveAlert: (alert) => set({ activeAlert: alert, alertDismissed: false }),
  dismissAlert: () => set({ alertDismissed: true }),

  setOptimizerResult: (r) => set({ optimizerResult: r }),
  setOptimizerLoading: (v) => set({ optimizerLoading: v }),

  clearAll: () => set({
    riskResult: null, aiAdvice: null, activeAlert: null,
    optimizerResult: null, riskError: null,
  }),
}))
