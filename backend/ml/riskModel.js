/**
 * riskModel.js
 * Pure JS Gradient Boosting Classifier for stampede risk prediction.
 * No external ML libraries needed — runs on any Node.js environment.
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Event type encoding ───────────────────────────────────────
const EVENT_TYPE_MAP = {
  'conference': 0, 'cultural': 0,
  'sports_match': 1, 'nightclub': 1,
  'music_concert': 2, 'parade': 2,
  'religious_gathering': 3, 'political_rally': 3,
  'emergency_evacuation': 4,
  'kumbh_mela': 5, 'mass_gathering': 5,
};

// ── Feature extraction ────────────────────────────────────────
function extractFeatures(params) {
  const {
    density = 3,
    attendance = 10000,
    capacity = 85,
    exits = 4,
    security = 50,
    eventType = 'sports_match',
    bottleneck = false,
    surge = false,
    narrow = false,
    alcohol = false,
    night = false,
    rain = false,
    vip = false,
    elevated = false,
    poorComms = false,
  } = params;

  const eventCode = EVENT_TYPE_MAP[eventType] ?? 2;

  return [
    parseFloat(density),
    Math.log1p(parseInt(attendance)),          // log-scale attendance
    parseFloat(capacity) / 100,                // normalize to 0–1
    1 / Math.max(1, parseInt(exits)),          // inverse: fewer exits = higher risk
    1 / Math.max(1, parseFloat(security) / 10), // inverse: lower security = higher risk
    eventCode / 5,                             // normalize event type
    bottleneck ? 1 : 0,
    surge ? 1 : 0,
    narrow ? 1 : 0,
    alcohol ? 1 : 0,
    night ? 1 : 0,
    rain ? 1 : 0,
    vip ? 1 : 0,
    elevated ? 1 : 0,
    poorComms ? 1 : 0,
    // Derived features
    parseFloat(density) * (parseFloat(capacity) / 100),   // density × overload
    (bottleneck ? 1 : 0) + (surge ? 1 : 0) + (narrow ? 1 : 0), // combined hazard
    Math.min(1, parseInt(attendance) / 100000),            // scaled attendance
  ];
}

// ── Simple Decision Tree node ─────────────────────────────────
class DecisionTree {
  constructor(maxDepth = 5) {
    this.maxDepth = maxDepth;
    this.tree = null;
  }

  train(features, targets) {
    this.tree = this._buildTree(features, targets, 0);
  }

  predict(feature) {
    return this._traverse(this.tree, feature);
  }

  _buildTree(features, targets, depth) {
    if (depth >= this.maxDepth || targets.length <= 2) {
      return { leaf: true, value: targets.reduce((a, b) => a + b, 0) / targets.length };
    }

    let bestGain = -Infinity;
    let bestSplit = null;

    for (let fi = 0; fi < features[0].length; fi++) {
      const vals = features.map(f => f[fi]).sort((a, b) => a - b);
      const thresholds = [...new Set(vals.map((v, i) => i > 0 ? (v + vals[i-1]) / 2 : null).filter(Boolean))];

      for (const threshold of thresholds.slice(0, 10)) {
        const leftIdx = features.map((f, i) => f[fi] <= threshold ? i : -1).filter(i => i >= 0);
        const rightIdx = features.map((f, i) => f[fi] > threshold ? i : -1).filter(i => i >= 0);

        if (!leftIdx.length || !rightIdx.length) continue;

        const gain = this._varianceReduction(targets, leftIdx, rightIdx);
        if (gain > bestGain) {
          bestGain = gain;
          bestSplit = { fi, threshold, leftIdx, rightIdx };
        }
      }
    }

    if (!bestSplit) {
      return { leaf: true, value: targets.reduce((a, b) => a + b, 0) / targets.length };
    }

    const { fi, threshold, leftIdx, rightIdx } = bestSplit;
    return {
      fi, threshold,
      left:  this._buildTree(leftIdx.map(i => features[i]),  leftIdx.map(i => targets[i]),  depth + 1),
      right: this._buildTree(rightIdx.map(i => features[i]), rightIdx.map(i => targets[i]), depth + 1),
    };
  }

  _traverse(node, feature) {
    if (node.leaf) return node.value;
    return feature[node.fi] <= node.threshold
      ? this._traverse(node.left, feature)
      : this._traverse(node.right, feature);
  }

  _varianceReduction(targets, leftIdx, rightIdx) {
    const variance = arr => {
      const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
      return arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length;
    };
    const total = variance(targets);
    const leftV = variance(leftIdx.map(i => targets[i]));
    const rightV = variance(rightIdx.map(i => targets[i]));
    const n = targets.length;
    return total - (leftIdx.length / n) * leftV - (rightIdx.length / n) * rightV;
  }
}

// ── Gradient Boosting Ensemble ────────────────────────────────
class GradientBoostingModel {
  constructor({ nEstimators = 40, learningRate = 0.12, maxDepth = 4 } = {}) {
    this.nEstimators = nEstimators;
    this.learningRate = learningRate;
    this.maxDepth = maxDepth;
    this.trees = [];
    this.basePrediction = 0;
    this.trained = false;
    this.featureImportance = [];
  }

  train(features, targets) {
    this.basePrediction = targets.reduce((a, b) => a + b, 0) / targets.length;
    let residuals = targets.map(t => t - this.basePrediction);

    for (let i = 0; i < this.nEstimators; i++) {
      const tree = new DecisionTree(this.maxDepth);
      tree.train(features, residuals);
      this.trees.push(tree);

      residuals = residuals.map((r, j) => r - this.learningRate * tree.predict(features[j]));
    }

    this.trained = true;
    console.log(`[ML] Gradient Boosting trained: ${this.nEstimators} trees, LR=${this.learningRate}`);
  }

  predict(feature) {
    let pred = this.basePrediction;
    for (const tree of this.trees) {
      pred += this.learningRate * tree.predict(feature);
    }
    return Math.min(100, Math.max(0, pred));
  }
}

// ── Model singleton ───────────────────────────────────────────
let model = null;

function loadAndTrain() {
  const raw = readFileSync(join(__dirname, 'dataset.json'), 'utf-8');
  const data = JSON.parse(raw);

  // Reconstruct features from dataset schema
  const features = data.map(d => [
    d.density,
    Math.log1p(d.attendance),
    d.capacity / 100,
    1 / Math.max(1, d.exits),
    1 / Math.max(1, d.security / 10),
    d.eventType / 5,
    d.bottleneck,
    d.surge,
    d.narrow,
    0, 0, 0, 0, 0, 0,  // alcohol/night/rain/vip/elevated/poorComms
    d.density * (d.capacity / 100),
    d.bottleneck + d.surge + d.narrow,
    Math.min(1, d.attendance / 100000),
  ]);

  const targets = data.map(d => d.riskScore);

  model = new GradientBoostingModel({ nEstimators: 40, learningRate: 0.12, maxDepth: 4 });
  model.train(features, targets);
  return model;
}

// Train on startup
try {
  loadAndTrain();
} catch (e) {
  console.warn('[ML] Model training deferred:', e.message);
}

// ── Public API ────────────────────────────────────────────────
export function predictRisk(params) {
  if (!model || !model.trained) loadAndTrain();

  const features = extractFeatures(params);
  const mlScore = model.predict(features);

  // Rule-based score (deterministic, always accurate)
  const ruleScore = computeRuleScore(params);

  // Hybrid score
  const hybridScore = Math.round(0.5 * mlScore + 0.5 * ruleScore);
  const probability = mlScore / 100;

  return {
    mlScore:      Math.round(mlScore),
    ruleScore:    Math.round(ruleScore),
    hybridScore:  Math.min(100, Math.max(0, hybridScore)),
    probability:  Math.round(probability * 100) / 100,
    level:        getRiskLevel(hybridScore),
    features:     extractFeatures(params),
  };
}

// ── Rule-based score (deterministic fallback & component) ─────
export function computeRuleScore(params) {
  const {
    density = 3,
    attendance = 10000,
    capacity = 85,
    exits = 4,
    security = 50,
    eventType = 'sports_match',
    bottleneck = false,
    surge = false,
    narrow = false,
    alcohol = false,
    night = false,
    rain = false,
    poorComms = false,
    elevated = false,
    unplanned = false,
  } = params;

  let score = 0;

  // Density (0–30 pts)
  const d = parseFloat(density);
  if (d < 1)      score += 0;
  else if (d < 2) score += 5;
  else if (d < 3) score += 10;
  else if (d < 4) score += 16;
  else if (d < 5) score += 22;
  else if (d < 6) score += 27;
  else if (d < 7) score += 30;
  else             score += 33;

  // Capacity overload (0–20 pts)
  const cap = parseFloat(capacity);
  if (cap <= 80)      score += 0;
  else if (cap <= 90) score += 4;
  else if (cap <= 100)score += 9;
  else if (cap <= 110)score += 14;
  else if (cap <= 120)score += 18;
  else                 score += 22;

  // Exits (0–15 pts)
  const ex = parseInt(exits);
  if (ex >= 8)     score += 0;
  else if (ex >= 6)score += 4;
  else if (ex >= 4)score += 8;
  else if (ex >= 3)score += 12;
  else if (ex >= 2)score += 15;
  else              score += 20;

  // Security ratio (0–10 pts)
  const sec = parseFloat(security);
  if (sec <= 20)       score += 0;
  else if (sec <= 40)  score += 2;
  else if (sec <= 60)  score += 4;
  else if (sec <= 80)  score += 6;
  else if (sec <= 100) score += 8;
  else                  score += 10;

  // Event type (0–10 pts)
  const evtScores = {
    'conference': 0, 'cultural': 1,
    'sports_match': 4, 'nightclub': 4,
    'music_concert': 5, 'parade': 6,
    'political_rally': 7, 'religious_gathering': 8,
    'emergency_evacuation': 10,
    'kumbh_mela': 10, 'mass_gathering': 9,
  };
  score += evtScores[eventType] ?? 5;

  // Risk factors (cumulative)
  if (bottleneck) score += 8;
  if (surge)      score += 6;
  if (narrow)     score += 5;
  if (alcohol)    score += 5;
  if (night)      score += 3;
  if (rain)       score += 4;
  if (poorComms)  score += 4;
  if (elevated)   score += 4;
  if (unplanned)  score += 6;

  return Math.min(100, Math.max(0, score));
}

export function getRiskLevel(score) {
  if (score >= 80) return 'CRITICAL';
  if (score >= 60) return 'HIGH';
  if (score >= 40) return 'MODERATE';
  if (score >= 20) return 'LOW';
  return 'MINIMAL';
}

export function getModelInfo() {
  return {
    trained: model?.trained ?? false,
    nEstimators: model?.nEstimators,
    learningRate: model?.learningRate,
    maxDepth: model?.maxDepth,
    datasetSize: 50,
  };
}
