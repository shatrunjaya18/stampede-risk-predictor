/**
 * advisorService.js
 * AI-powered risk advisor using Google Gemini API (FREE tier).
 * Includes retry logic, rate limit handling, and smart fallbacks.
 * Get free API key: https://aistudio.google.com/app/apikey
 */

import axios from 'axios';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

// Models tried in order — each has its own free quota
const GEMINI_MODELS = [
  'gemini-1.5-flash-8b',   // lightest, highest free quota
  'gemini-1.5-flash',      // standard free
  'gemini-2.0-flash',      // newer
  'gemini-1.0-pro',        // fallback
];

// Sleep helper
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ── Core Gemini API call with retry + model fallback ──────────
async function callGemini(prompt, maxTokens = 1200) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY not configured. Get free key at https://aistudio.google.com/app/apikey');
  }

  for (const model of GEMINI_MODELS) {
    // Try each model up to 2 times (handles brief 429 bursts)
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const url = `${GEMINI_API_BASE}/${model}:generateContent?key=${apiKey}`;
        const res = await axios.post(url, {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: maxTokens, temperature: 0.3 },
        }, {
          headers: { 'Content-Type': 'application/json' },
          timeout: 35000,
        });

        const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (text) {
          console.log(`[Gemini] Success with model: ${model}`);
          return text.trim();
        }
      } catch (err) {
        const status = err.response?.status;
        const errMsg = err.response?.data?.error?.message || err.message;

        if (status === 429) {
          // Rate limited — extract wait time from error message if available
          const waitMatch = errMsg.match(/retry in ([\d.]+)s/i);
          const waitSec = waitMatch ? Math.min(parseFloat(waitMatch[1]), 15) : 8;

          if (attempt === 1) {
            // First attempt: wait a bit and retry same model
            console.warn(`[Gemini] ${model} rate limited. Waiting ${waitSec}s then retrying...`);
            await sleep(waitSec * 1000);
            continue; // retry same model
          } else {
            // Second attempt still 429 — move to next model
            console.warn(`[Gemini] ${model} still rate limited. Trying next model...`);
            break; // break inner loop, try next model
          }
        }

        if (status === 404 || status === 400) {
          // Model not available — try next immediately
          console.warn(`[Gemini] ${model} not available (${status}). Trying next...`);
          break;
        }

        // Any other error — throw immediately
        throw new Error(`Gemini API error: ${errMsg}`);
      }
    }
  }

  // All models exhausted — return null so caller can use fallback
  console.warn('[Gemini] All models rate limited or unavailable. Using built-in fallback.');
  return null;
}

// ── AI Risk Advice ────────────────────────────────────────────
export async function generateRiskAdvice(params) {
  const {
    hybridScore, mlScore, ruleScore, level,
    density, attendance, capacity, exits, security,
    eventType, factors = [], simulationData = null,
  } = params;

  const prompt = `You are a senior crowd safety expert. Analyze this event and provide critical safety advice.

EVENT PARAMETERS:
- Crowd Density: ${density} p/m2
- Attendance: ${parseInt(attendance).toLocaleString()} people
- Venue Capacity: ${capacity}%
- Number of Exits: ${exits}
- Security Ratio: 1 officer per ${security} attendees
- Event Type: ${eventType}
- Active Risk Factors: ${factors.length ? factors.join(', ') : 'None'}

RISK ASSESSMENT:
- Hybrid Risk Score: ${hybridScore}/100
- ML Score: ${mlScore}/100
- Rule Score: ${ruleScore}/100
- Risk Level: ${level}
${simulationData ? `- Avg Panic: ${(simulationData.avgPanic * 100).toFixed(1)}%` : ''}

Return ONLY valid JSON (no markdown fences, no extra text):
{"summary":"2-3 sentence summary","criticalFactors":[{"factor":"name","severity":"HIGH","impact":"description"}],"immediateActions":["action1","action2","action3"],"preventiveRecommendations":["rec1","rec2","rec3"],"evacuationProtocol":"guidance or empty string","alertLevel":"WARNING"}

alertLevel must be one of: SAFE, MONITOR, WARNING, CRITICAL, EVACUATE`;

  const raw = await callGemini(prompt);

  // If Gemini returned something, parse it
  if (raw) {
    try {
      const start = raw.indexOf('{'), end = raw.lastIndexOf('}') + 1;
      if (start !== -1 && end > start) return JSON.parse(raw.slice(start, end));
    } catch { /* fall through to built-in */ }
  }

  // Built-in fallback — always works even without API
  return buildFallbackAdvice({ hybridScore, level, density, exits, security, capacity, factors, eventType });
}

// ── Built-in Fallback Advisor (no API needed) ─────────────────
function buildFallbackAdvice({ hybridScore, level, density, exits, security, capacity, factors, eventType }) {
  const isHigh     = level === 'HIGH' || level === 'CRITICAL';
  const isCritical = level === 'CRITICAL';

  const criticalFactors = [];
  if (parseFloat(density) >= 5)    criticalFactors.push({ factor: 'High Crowd Density',    severity: 'HIGH', impact: `${density} p/m² exceeds safe limit of 4 p/m²` });
  if (parseFloat(capacity) > 100)  criticalFactors.push({ factor: 'Over Capacity',          severity: 'HIGH', impact: `Venue at ${capacity}% — exceeds maximum safe occupancy` });
  if (parseInt(exits) <= 2)        criticalFactors.push({ factor: 'Insufficient Exits',     severity: 'HIGH', impact: `Only ${exits} exits for this crowd size` });
  if (parseInt(security) > 80)     criticalFactors.push({ factor: 'Low Security Coverage',  severity: 'MED',  impact: `1 officer per ${security} people is insufficient` });
  if (factors.includes('bottleneck')) criticalFactors.push({ factor: 'Bottleneck Zones',    severity: 'HIGH', impact: 'Crowd compression points identified — high crush risk' });
  if (factors.includes('surge'))      criticalFactors.push({ factor: 'Surge Events',         severity: 'MED',  impact: 'Periodic crowd surges increase stampede probability' });
  if (criticalFactors.length === 0)   criticalFactors.push({ factor: 'Crowd Density',        severity: 'MED',  impact: `Current density ${density} p/m² — monitor closely` });

  const immediateActions = isCritical ? [
    'HALT all entry immediately — close all gates now',
    'Deploy ALL available security to crowd zones',
    'Call 112 (Emergency) and 108 (Ambulance) immediately',
    'Activate PA system — announce calm evacuation',
    'Open ALL emergency exits simultaneously',
  ] : isHigh ? [
    'Stop entry at all gates — no new admissions',
    'Double security at bottleneck and high-density zones',
    'Open additional emergency exits',
    'Alert medical standby teams',
    'Broadcast crowd management announcements via PA',
  ] : [
    'Increase security patrol frequency in dense zones',
    'Monitor exit flow and capacity every 10 minutes',
    'Reduce entry rate by 30% to stabilize crowd density',
  ];

  const preventiveRecommendations = [
    `Increase exit count to minimum ${Math.max(6, parseInt(exits) + 2)} for this attendance level`,
    `Improve security ratio to at least 1:40 (currently 1:${security})`,
    'Install real-time crowd density sensors at key zones',
    'Conduct pre-event crowd flow simulation before future events',
    'Establish dedicated emergency communication channel with police',
  ];

  return {
    summary: isCritical
      ? `CRITICAL stampede risk detected. Hybrid score ${hybridScore}/100 with density ${density} p/m² and only ${exits} exits. Immediate intervention required to prevent crowd crush.`
      : isHigh
      ? `HIGH risk conditions at this event. Score ${hybridScore}/100 indicates dangerous crowd density (${density} p/m²) relative to exit capacity (${exits} exits). Active monitoring and crowd control required.`
      : `Moderate crowd safety concern with risk score ${hybridScore}/100. Density of ${density} p/m² with ${exits} exits is manageable but requires careful monitoring and proactive crowd flow management.`,
    criticalFactors,
    immediateActions,
    preventiveRecommendations,
    evacuationProtocol: isCritical
      ? `Begin controlled evacuation immediately. Direct crowd to ALL ${exits} exits simultaneously. Staff must guide flow — do NOT allow running. PA announcement: "Please walk calmly to the nearest exit." Call 112 now.`
      : '',
    alertLevel: isCritical ? 'EVACUATE' : isHigh ? 'CRITICAL' : level === 'MODERATE' ? 'WARNING' : 'MONITOR',
    source: 'built-in-fallback',
  };
}

// ── Simulation Analysis ───────────────────────────────────────
export async function analyzeSimulation(simData) {
  const { particles = [], exits = [], params = {} } = simData;

  const avgPanic = particles.length
    ? particles.reduce((s, p) => s + p.panic, 0) / particles.length : 0;

  const exitPressure = exits.map(exit => ({
    id: exit.label || 'Exit',
    count: particles.filter(p => Math.hypot(p.x - exit.cx, p.y - exit.cy) < 40).length,
  }));

  const congestionZones = detectCongestionZones(particles);

  const prompt = `Crowd simulation data. Return ONLY valid JSON, no extra text.

People: ${particles.length}, panic: ${(avgPanic*100).toFixed(1)}%, density: ${params.density||'?'} p/m2, event: ${params.eventType||'?'}, congestion zones: ${congestionZones.length}

{"overallStatus":"NORMAL","exitAnalysis":[{"exit":"Exit","status":"CLEAR","recommendation":"Monitor closely"}],"congestionWarnings":[],"estimatedEvacuationTime":"5 minutes","interventionNeeded":false,"interventionActions":[]}

overallStatus must be: NORMAL, STRESSED, or CRITICAL`;

  const raw = await callGemini(prompt, 500);

  if (raw) {
    try {
      const start = raw.indexOf('{'), end = raw.lastIndexOf('}') + 1;
      if (start !== -1 && end > start) {
        return { ...JSON.parse(raw.slice(start, end)), avgPanic, exitPressure, congestionZones };
      }
    } catch { /* fall through */ }
  }

  // Fallback simulation analysis
  return {
    overallStatus: avgPanic > 0.6 ? 'CRITICAL' : avgPanic > 0.3 ? 'STRESSED' : 'NORMAL',
    exitAnalysis: exits.map(e => ({
      exit: e.label || 'Exit',
      status: exitPressure.find(ep => ep.id === (e.label || 'Exit'))?.count > 20 ? 'CONGESTED' : 'CLEAR',
      recommendation: 'Monitor crowd flow near this exit',
    })),
    congestionWarnings: congestionZones.length > 0
      ? [`${congestionZones.length} congestion zone(s) detected — deploy staff immediately`]
      : [],
    estimatedEvacuationTime: `${Math.round(5 + particles.length / 200)} minutes`,
    interventionNeeded: avgPanic > 0.5,
    interventionActions: avgPanic > 0.5
      ? ['Reduce crowd density in high-panic zones', 'Open additional exits', 'Deploy crowd control barriers']
      : [],
    avgPanic, exitPressure, congestionZones,
  };
}

// ── Layout Optimizer (pure algorithm — no API needed) ──────────
export async function optimizeLayout(baseParams) {
  const { computeRuleScore } = await import('../ml/riskModel.js');

  const configurations = [];
  for (let exits = 2; exits <= 14; exits += 2) {
    for (let security = 10; security <= 100; security += 10) {
      const score = computeRuleScore({ ...baseParams, exits, security });
      configurations.push({ exits, security, score });
    }
  }

  configurations.sort((a, b) => a.score - b.score);
  const top3    = configurations.slice(0, 3);
  const worst   = configurations[configurations.length - 1];
  const current = computeRuleScore(baseParams);

  return {
    currentScore:       Math.round(current),
    optimal:            top3[0],
    top3Configurations: top3.map(c => ({ ...c, score: Math.round(c.score) })),
    worstCase:          { ...worst, score: Math.round(worst.score) },
    improvement:        Math.round(current - top3[0].score),
    allConfigurations:  configurations.map(c => ({ ...c, score: Math.round(c.score) })),
    recommendation:     `Optimal: ${top3[0].exits} exits + 1:${top3[0].security} security ratio reduces risk by ${Math.round(current - top3[0].score)} points (${Math.round(current)} → ${Math.round(top3[0].score)}).`,
  };
}

// ── Alert Generator (rule-based — no API needed) ──────────────
export async function generateAlert(riskData) {
  const { hybridScore, level, params } = riskData;
  return {
    level,
    score: hybridScore,
    timestamp: new Date().toISOString(),
    shouldAlert:    hybridScore >= 60,
    shouldEvacuate: hybridScore >= 85,
    messages: {
      en: getAlertText('en', level, params),
      hi: getAlertText('hi', level, params),
      ta: getAlertText('ta', level, params),
      te: getAlertText('te', level, params),
      mr: getAlertText('mr', level, params),
    },
    securityInstructions: getSecurityInstructions(level),
    emergencyContacts: getEmergencyContacts(),
  };
}

// ── AI Incident Report ────────────────────────────────────────
export async function generateIncidentReport(fields) {
  const prompt = `Write a formal post-incident crowd safety report for Indian authorities (District Magistrate / NDMA).

Details:
Date/Time: ${fields.datetime || 'Not specified'}
Venue: ${fields.venue}
Event: ${fields.event}
Crowd Size: ${fields.crowd || 'Unknown'}
Incident Type: ${fields.type}
Casualties: ${fields.casualties || 'None reported'}
Weather: ${fields.weather || 'Not recorded'}
Security Deployed: ${fields.security || 'Not specified'}
Trigger: ${fields.trigger || 'Under investigation'}
Actions Taken: ${fields.actions || 'Standard protocols followed'}

Write a complete formal report with these sections:
1. INCIDENT SUMMARY
2. TIMELINE OF EVENTS
3. CROWD CONDITIONS ANALYSIS
4. RESPONSE ACTIONS TAKEN
5. CASUALTIES AND MEDICAL RESPONSE
6. ROOT CAUSE ANALYSIS
7. RECOMMENDATIONS FOR FUTURE EVENTS
8. OFFICER DECLARATION

Use formal official language. Reference NDMA Crowd Management Guidelines 2014 where applicable.`;

  const raw = await callGemini(prompt, 1500);
  return raw || buildFallbackReport(fields);
}

function buildFallbackReport(fields) {
  const now = new Date().toLocaleDateString('en-IN');
  return `OFFICIAL CROWD INCIDENT REPORT
=======================================
Generated: ${now}

1. INCIDENT SUMMARY
Date/Time: ${fields.datetime || 'Not specified'}
Venue: ${fields.venue}
Event: ${fields.event}
Crowd Size: ${fields.crowd || 'Unknown'}
Incident Type: ${fields.type}
Casualties: ${fields.casualties || 'None reported'}

2. TIMELINE OF EVENTS
[To be completed by incident commander based on field records]

3. CROWD CONDITIONS ANALYSIS
Weather: ${fields.weather || 'Not recorded'}
Security Deployed: ${fields.security || 'Not specified'}
Trigger: ${fields.trigger || 'Under investigation'}

4. RESPONSE ACTIONS TAKEN
${fields.actions || 'Standard crowd management protocols were activated.'}

5. CASUALTIES AND MEDICAL RESPONSE
Reported casualties: ${fields.casualties || 'None'}
Medical teams were deployed per standard protocol.

6. ROOT CAUSE ANALYSIS
Primary cause under investigation. Preliminary assessment suggests crowd density management improvement required.

7. RECOMMENDATIONS FOR FUTURE EVENTS
1. Conduct pre-event crowd density assessment
2. Increase security ratio to 1:40 minimum
3. Install real-time crowd monitoring systems
4. Establish clear emergency communication channels
5. Conduct regular staff training on crowd safety protocols

8. OFFICER DECLARATION
I hereby certify that the information provided in this report is accurate to the best of my knowledge.

Signature: _______________________
Designation: _______________________
Date: ${now}`;
}

// ── Helpers ───────────────────────────────────────────────────
function detectCongestionZones(particles) {
  const grid = {};
  particles.forEach(p => {
    const key = `${Math.floor(p.x / 80)},${Math.floor(p.y / 80)}`;
    grid[key] = (grid[key] || 0) + 1;
  });
  return Object.entries(grid)
    .filter(([, c]) => c > 8)
    .map(([zone, count]) => ({ zone, count }));
}

function getAlertText(lang, level, params) {
  const d = params?.density || '?';
  const TEXTS = {
    en: {
      CRITICAL: `🚨 CRITICAL: Stampede risk CRITICAL. Density: ${d} p/m². HALT entry NOW. Deploy ALL security. Call 112. Start evacuation.`,
      HIGH:     `⚠️ HIGH RISK: Crowd conditions dangerous. Density ${d} p/m². Stop entry. Deploy extra security. Monitor exits.`,
      MODERATE: `⚠️ WARNING: Crowd density increasing (${d} p/m²). Increase monitoring. Brief security team.`,
      LOW:      `ℹ️ INFO: Crowd manageable. Density ${d} p/m². Continue standard monitoring.`,
      MINIMAL:  `✅ SAFE: All parameters within safe limits. Normal operations continue.`,
    },
    hi: {
      CRITICAL: `🚨 अत्यंत खतरा: भगदड़ का गंभीर खतरा। घनत्व: ${d} व्यक्ति/मी²। तुरंत प्रवेश बंद करें। 112 पर कॉल करें।`,
      HIGH:     `⚠️ उच्च जोखिम: भीड़ खतरनाक है। घनत्व ${d}। प्रवेश बंद करें। अतिरिक्त सुरक्षा तैनात करें।`,
      MODERATE: `⚠️ चेतावनी: भीड़ बढ़ रही है (${d} व्यक्ति/मी²)। निगरानी बढ़ाएं।`,
      LOW:      `ℹ️ सूचना: भीड़ सामान्य है। निगरानी जारी रखें।`,
      MINIMAL:  `✅ सुरक्षित: सभी मापदंड सामान्य हैं।`,
    },
    ta: {
      CRITICAL: `🚨 மிகவும் ஆபத்து: ஓட்டப்படை ஆபத்து! அடர்த்தி ${d} பேர்/மீ². உடனே நுழைவை நிறுத்துங்கள். 112 அழையுங்கள்.`,
      HIGH:     `⚠️ அதிக ஆபத்து: கூட்டம் அபாயகரம். நுழைவை நிறுத்துங்கள். பாதுகாப்பை அதிகரிக்கவும்.`,
      MODERATE: `⚠️ எச்சரிக்கை: கூட்ட அடர்த்தி அதிகரிக்கிறது (${d}). கண்காணிப்பை அதிகரிக்கவும்.`,
      LOW:      `ℹ️ தகவல்: கூட்ட நிலை சாதாரணம்.`,
      MINIMAL:  `✅ பாதுகாப்பானது: அனைத்தும் சாதாரண வரம்பில்.`,
    },
    te: {
      CRITICAL: `🚨 అత్యంత ప్రమాదం: తొక్కిసలాట ప్రమాదం! సాంద్రత ${d}. వెంటనే ప్రవేశం ఆపండి. 112కి కాల్ చేయండి.`,
      HIGH:     `⚠️ అధిక ప్రమాదం: జనసమ్మర్థం ప్రమాదకరం. ప్రవేశం ఆపండి. భద్రత పెంచండి.`,
      MODERATE: `⚠️ హెచ్చరిక: జనసాంద్రత పెరుగుతోంది (${d}). నిఘా పెంచండి.`,
      LOW:      `ℹ️ సమాచారం: జన పరిస్థితి సాధారణం.`,
      MINIMAL:  `✅ సురక్షితం: అన్ని పారామీటర్లు సురక్షితం.`,
    },
    mr: {
      CRITICAL: `🚨 अत्यंत धोका: चेंगराचेंगरीचा धोका! घनता ${d}. तातडीने प्रवेश थांबवा. 112 वर कॉल करा.`,
      HIGH:     `⚠️ उच्च धोका: गर्दी धोकादायक आहे. प्रवेश थांबवा. अतिरिक्त सुरक्षा तैनात करा.`,
      MODERATE: `⚠️ इशारा: गर्दी वाढत आहे (${d}). देखरेख वाढवा.`,
      LOW:      `ℹ️ माहिती: गर्दी सामान्य आहे.`,
      MINIMAL:  `✅ सुरक्षित: सर्व मापदंड सामान्य आहेत.`,
    },
  };
  return TEXTS[lang]?.[level] || TEXTS.en[level] || '';
}

function getSecurityInstructions(level) {
  const MAP = {
    CRITICAL: [
      'HALT all entry immediately — close all gates',
      'Deploy ALL available security to crowd zones',
      'Activate emergency PA broadcast system now',
      'Call 112 (Emergency) and notify nearest hospital',
      'Begin controlled evacuation via ALL exits simultaneously',
      'Establish incident command post away from crowd',
    ],
    HIGH: [
      'Stop entry at all gates — no new admissions',
      'Double security at identified bottleneck points',
      'Open ALL emergency exits immediately',
      'Alert medical standby teams to prepare',
      'Increase PA announcements every 5 minutes',
    ],
    MODERATE: [
      'Increase security patrol frequency',
      'Monitor exit capacity every 10 minutes',
      'Reduce entry rate by 50%',
      'Brief incident response team — put on standby',
    ],
    LOW: [
      'Continue standard monitoring protocols',
      'Ensure all exits remain unobstructed',
      'Keep all communication channels open',
    ],
    MINIMAL: [
      'Standard monitoring — no special action needed',
      'Regular perimeter checks every 30 minutes',
    ],
  };
  return MAP[level] || MAP.LOW;
}

function getEmergencyContacts() {
  return [
    { name: 'National Emergency', number: '112' },
    { name: 'Ambulance',          number: '108' },
    { name: 'Police',             number: '100' },
    { name: 'Fire Brigade',       number: '101' },
    { name: 'Women Helpline',     number: '1091' },
    { name: 'NDMA Helpline',      number: '1078' },
    { name: 'SDRF Disaster',      number: '1077' },
  ];
}

// ── AI Crowd Manager — MULTI-ROUTE real-time guidance ─────────
export async function generateCrowdGuidance(params) {
  const {
    density, attendance, exits, capacity, eventType,
    panicLevel, congestionZones = [], exitPressures = [],
    venueWidth, venueHeight, factors = [],
  } = params

  const numExits = parseInt(exits) || 4
  const pressureText = exitPressures.length
    ? exitPressures.map((e, i) => `Exit ${i+1} (${e.label}): ${e.count} people waiting, status: ${e.pressure}`).join('\n')
    : 'No exit pressure data'

  const prompt = `You are an AI crowd safety commander managing a LIVE emergency. People's lives depend on splitting the crowd safely across MULTIPLE exits.

LIVE SITUATION:
- Event type: ${eventType}
- Total people: ${parseInt(attendance).toLocaleString()}
- Crowd density: ${density} p/m²
- Available exits: ${numExits}
- Panic level: ${Math.round(panicLevel * 100)}%
- Venue capacity: ${capacity}%
- Risk factors: ${factors.join(', ') || 'none'}

EXIT PRESSURE (real-time):
${pressureText}

CRITICAL RULE: You MUST assign ALL ${numExits} exits as active routes. Split the crowd across multiple exits to PREVENT dangerous crowding at any single exit. Assign each exit a zone of the crowd.

Return ONLY valid JSON:
{
  "situationStatus": "STRESSED",
  "overallInstruction": "Single clear 15-word instruction for everyone",
  "crowdSplitStrategy": "One sentence explaining how the crowd is split (e.g. North crowd → Gate A, South crowd → Gate B)",
  "exitRoutes": [
    {
      "exitId": "exact exit label from pressure data",
      "priority": 1,
      "safetyScore": 88,
      "currentPressure": "CLEAR",
      "assignedZone": "Which crowd zone uses this exit (e.g. North Stand, Front Section)",
      "percentOfCrowd": 25,
      "instruction": "If you are in [zone], walk to this exit",
      "color": "#00d68f"
    }
  ],
  "safeZones": [
    {"id": 1, "label": "Zone name", "description": "why safe", "direction": "North"}
  ],
  "panicInstructions": [
    "Step by step instruction 1",
    "Step 2",
    "Step 3",
    "Step 4"
  ],
  "securityActions": [
    "Security action 1",
    "Security action 2",
    "Security action 3"
  ],
  "assemblyPoints": [
    {"label": "Assembly Point A", "location": "Open ground north of venue", "capacity": 500}
  ],
  "broadcastMessage": "PA announcement in simple language, mention which zones go to which exits",
  "estimatedEvacTime": "X minutes",
  "doNotDo": ["mistake 1", "mistake 2", "mistake 3"]
}`

  const raw = await callGemini(prompt, 1200)

  if (raw) {
    try {
      const start = raw.indexOf('{'), end = raw.lastIndexOf('}') + 1
      if (start !== -1 && end > start) {
        const parsed = JSON.parse(raw.slice(start, end))
        // Enrich with canvas positions using INDEX-BASED matching (no string match bugs)
        // exitRoutes[i] maps to exitPressures[i] by position — same order guaranteed
        if (parsed.exitRoutes && exitPressures.length) {
          const CANVAS_LABELS = [
            'North Exit','South Exit','West Exit','East Exit',
            'Gate A','Gate B','Gate C','Gate D',
            'Gate E','Gate F','Gate G','Gate H',
          ]
          const COLORS = ['#00d68f','#4da6ff','#ffb800','#ff9900','#c084fc','#38bdf8','#a3e635','#fb923c','#f472b6','#34d399','#22d3ee','#f59e0b']
          const numR = Math.min(parsed.exitRoutes.length, exitPressures.length)
          const baseP = Math.floor(100 / numR)
          const rem   = 100 - baseP * numR
          parsed.exitRoutes = parsed.exitRoutes.slice(0, numR).map((route, idx) => ({
            ...route,
            exitId:         CANVAS_LABELS[idx] || `Gate ${idx+1}`,
            color:          route.color || COLORS[idx % COLORS.length],
            percentOfCrowd: route.percentOfCrowd || (idx === numR-1 ? baseP+rem : baseP),
            cx:             exitPressures[idx]?.cx,
            cy:             exitPressures[idx]?.cy,
          }))
        }
        return parsed
      }
    } catch { /* fallthrough */ }
  }

  return buildFallbackCrowdGuidance(params)
}

function buildFallbackCrowdGuidance({ density, exits, attendance, panicLevel, exitPressures, eventType, capacity }) {
  const numExits = Math.min(parseInt(exits) || 4, exitPressures?.length || 4)
  const isCritical = panicLevel > 0.6 || density > 7
  const isStressed = panicLevel > 0.3 || density > 5

  // Canvas exit labels in exact same order as buildExits() on frontend
  const CANVAS_EXIT_LABELS = [
    'North Exit', 'South Exit', 'West Exit',  'East Exit',
    'Gate A',     'Gate B',     'Gate C',      'Gate D',
    'Gate E',     'Gate F',     'Gate G',      'Gate H',
  ]

  const ZONE_NAMES = [
    'North Section', 'South Section', 'West Section',  'East Section',
    'Center-North',  'Center-South',  'Left Wing',     'Right Wing',
    'Upper Level',   'Lower Level',   'North-East',    'South-West',
  ]
  const ROUTE_COLORS = ['#00d68f','#4da6ff','#ffb800','#ff9900','#c084fc','#38bdf8','#a3e635','#fb923c','#f472b6','#34d399','#22d3ee','#f59e0b']

  // Build one route per exit, using index-based labels (matches frontend canvas exactly)
  const basePercent = Math.floor(100 / numExits)
  const remainder   = 100 - basePercent * numExits

  const exitRoutes = Array.from({ length: numExits }, (_, i) => {
    const exitLabel = CANVAS_EXIT_LABELS[i] || `Gate ${i + 1}`
    const matchedExit = (exitPressures || [])[i] || { count: 0, pressure: 'CLEAR' }
    return {
      exitId:          exitLabel,                         // matches canvas label exactly
      priority:        i + 1,
      safetyScore:     Math.max(10, 95 - matchedExit.count * 2 - i * 3),
      currentPressure: matchedExit.pressure || 'CLEAR',
      assignedZone:    ZONE_NAMES[i % ZONE_NAMES.length],
      percentOfCrowd:  i === numExits - 1 ? basePercent + remainder : basePercent,
      instruction:     `If you are in the ${ZONE_NAMES[i % ZONE_NAMES.length]}, walk to ${exitLabel} now`,
      color:           ROUTE_COLORS[i % ROUTE_COLORS.length],
      cx:              matchedExit.cx,
      cy:              matchedExit.cy,
    }
  })

  const topExit  = exitRoutes[0]?.exitId || 'North Exit'
  const top2Exit = exitRoutes[1]?.exitId || 'South Exit'
  const top3Exit = exitRoutes[2]?.exitId || 'East Exit'

  return {
    situationStatus: isCritical ? 'CRITICAL' : isStressed ? 'PANIC' : 'STRESSED',
    overallInstruction: `Stay calm. Walk to YOUR assigned exit. Do NOT follow everyone to one exit.`,
    crowdSplitStrategy: `Crowd is split across ${numExits} exits. ${topExit} handles ${exitRoutes[0]?.percentOfCrowd || 30}%, ${top2Exit} handles ${exitRoutes[1]?.percentOfCrowd || 25}%, remaining exits split the rest equally.`,
    exitRoutes,
    safeZones: [
      { id: 1, label: 'Venue Perimeter',  description: 'Move toward the walls — less crowded, easier to breathe', direction: 'Edges' },
      { id: 2, label: 'Exit Corridors',   description: 'Controlled flow zones staffed by security officers',      direction: 'Any exit' },
      { id: 3, label: 'Assembly Areas',   description: 'Outside venue — safe gathering point away from panic',    direction: 'Outside' },
    ],
    panicInstructions: [
      `🛑 STOP moving — do NOT push the person in front of you`,
      `👀 Look at the signs — find YOUR zone's assigned exit`,
      `🚶 Walk at normal pace — running causes falls and crush injuries`,
      `👐 Keep arms slightly out to protect your chest space`,
      `📣 Listen to PA announcements — follow security staff only`,
      `➡️ Your exit: ${topExit} (North), ${top2Exit} (South), ${top3Exit} (East) — look for your zone`,
    ],
    securityActions: [
      `Station officers at ALL ${numExits} exits — do not concentrate at one`,
      `Actively redirect crowd: shout zone assignments, use hand signals`,
      `Form human corridor from crowd center to each exit`,
      `Open ALL emergency exits fully — no partial openings`,
      `Call 112 immediately — request additional crowd control support`,
      `Clear 5-metre safety buffer around each exit now`,
    ],
    assemblyPoints: [
      { label: 'Assembly Point A', location: 'Main parking area (north)', capacity: 3000 },
      { label: 'Assembly Point B', location: 'Open ground (south of venue)', capacity: 2000 },
      { label: 'Assembly Point C', location: 'Road median (east)', capacity: 1000 },
    ],
    broadcastMessage: `Attention everyone. PLEASE DO NOT rush to one exit. ${topExit} is for the North section. ${top2Exit} is for the South section. ${top3Exit} is for the East section. Walk calmly to your nearest exit. Security will guide you. Do not run. You are safe. Walk slowly.`,
    estimatedEvacTime: `${Math.round(4 + parseInt(attendance || 5000) / (numExits * 500))} minutes`,
    doNotDo: [
      'Do NOT all rush to the same exit — it creates deadly crush',
      'Do NOT run — running causes falls and crowd compression',
      'Do NOT push — pressure from behind is the main cause of stampede deaths',
      'Do NOT use your phone while walking — watch where you are going',
      'Do NOT go against the crowd flow — move with your assigned zone',
    ],
  }
}
