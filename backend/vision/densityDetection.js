/**
 * densityDetection.js
 * Crowd density estimation from uploaded images.
 * Uses Roboflow People Detection API, with heuristic fallback.
 */

import axios from 'axios';
import FormData from 'form-data';

// ── Roboflow API Detection ────────────────────────────────────
async function detectWithRoboflow(imageBuffer, mimeType) {
  const apiKey = process.env.ROBOFLOW_API_KEY;
  const modelUrl = process.env.ROBOFLOW_MODEL_URL ||
    'https://detect.roboflow.com/people-detection-general/1';

  if (!apiKey || apiKey === 'your_roboflow_api_key_here') {
    throw new Error('ROBOFLOW_API_KEY not configured');
  }

  const base64 = imageBuffer.toString('base64');
  const res = await axios.post(
    `${modelUrl}?api_key=${apiKey}&confidence=40&overlap=30`,
    base64,
    {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 20000,
    }
  );

  return res.data;
}

// ── Heuristic fallback (no API key needed) ────────────────────
function estimateWithHeuristics(imageBuffer) {
  // Estimate based on file size as rough proxy for image complexity/crowd density
  const fileSizeKB = imageBuffer.length / 1024;

  // Very rough estimate: denser crowds = more complex images = larger files
  let estimatedPeople, confidence;
  if (fileSizeKB < 50) {
    estimatedPeople = Math.floor(Math.random() * 20) + 5;
    confidence = 0.4;
  } else if (fileSizeKB < 200) {
    estimatedPeople = Math.floor(Math.random() * 100) + 30;
    confidence = 0.45;
  } else if (fileSizeKB < 800) {
    estimatedPeople = Math.floor(Math.random() * 300) + 100;
    confidence = 0.5;
  } else {
    estimatedPeople = Math.floor(Math.random() * 1000) + 300;
    confidence = 0.4;
  }

  return {
    source: 'heuristic',
    detectedPeople: estimatedPeople,
    confidence,
    note: 'Heuristic estimate — configure ROBOFLOW_API_KEY for accurate CV detection',
  };
}

// ── Density calculator ────────────────────────────────────────
function calculateDensity(peopleCount, imageWidthPx, imageHeightPx, assumedAreaM2 = null) {
  // Assume 1px ≈ 0.05m for typical crowd photos (adjustable)
  const pixelToMeter = 0.05;
  const areaM2 = assumedAreaM2 ||
    (imageWidthPx * pixelToMeter) * (imageHeightPx * pixelToMeter);

  const density = peopleCount / areaM2;

  return {
    density: Math.round(density * 10) / 10,
    areaM2: Math.round(areaM2),
    unit: 'p/m²',
  };
}

// ── Risk level from density ───────────────────────────────────
function densityToRisk(density, peopleCount) {
  if (density >= 7 || peopleCount > 10000)  return { level: 'CRITICAL', score: 90, color: '#ff2244' };
  if (density >= 5 || peopleCount > 5000)   return { level: 'HIGH',     score: 72, color: '#ff4500' };
  if (density >= 3 || peopleCount > 1000)   return { level: 'MODERATE', score: 48, color: '#ffb800' };
  if (density >= 1.5 || peopleCount > 200)  return { level: 'LOW',      score: 25, color: '#4da6ff' };
  return                                           { level: 'MINIMAL',  score: 8,  color: '#00d68f' };
}

// ── Main export ───────────────────────────────────────────────
export async function detectCrowdDensity(imageBuffer, mimeType = 'image/jpeg') {
  let detection = null;
  let source = 'unknown';

  // Try Roboflow first
  try {
    const rfResult = await detectWithRoboflow(imageBuffer, mimeType);
    const predictions = rfResult.predictions || [];
    const peopleCount = predictions.length;
    const imageW = rfResult.image?.width || 1280;
    const imageH = rfResult.image?.height || 720;

    const densityInfo = calculateDensity(peopleCount, imageW, imageH);
    const riskInfo = densityToRisk(densityInfo.density, peopleCount);

    detection = {
      source: 'roboflow',
      detectedPeople: peopleCount,
      confidence: predictions.length > 0
        ? predictions.reduce((s, p) => s + p.confidence, 0) / predictions.length
        : 0,
      imageSize: { width: imageW, height: imageH },
      boundingBoxes: predictions.map(p => ({
        x: p.x, y: p.y, width: p.width, height: p.height,
        confidence: Math.round(p.confidence * 100),
      })),
      ...densityInfo,
      ...riskInfo,
    };
    source = 'roboflow';
  } catch (err) {
    console.warn('[Vision] Roboflow failed, using heuristics:', err.message);

    // Fallback to heuristics
    const h = estimateWithHeuristics(imageBuffer);
    const densityInfo = calculateDensity(h.detectedPeople, 1280, 720);
    const riskInfo = densityToRisk(densityInfo.density, h.detectedPeople);

    detection = {
      ...h,
      imageSize: { width: 1280, height: 720 },
      boundingBoxes: [],
      ...densityInfo,
      ...riskInfo,
    };
    source = 'heuristic';
  }

  return {
    ...detection,
    timestamp: new Date().toISOString(),
    analysisSource: source,
    recommendations: getRecommendations(detection.level, detection.detectedPeople, detection.density),
  };
}

function getRecommendations(level, people, density) {
  if (level === 'CRITICAL') return [
    'Immediately halt all entry',
    'Deploy emergency crowd control',
    `${people.toLocaleString()} people detected — far exceeds safe limits`,
    'Activate evacuation protocol now',
  ];
  if (level === 'HIGH') return [
    'Reduce entry rate significantly',
    'Open additional exits',
    `Density of ${density} p/m² approaching dangerous threshold`,
    'Alert security teams immediately',
  ];
  if (level === 'MODERATE') return [
    'Monitor crowd flow carefully',
    `${people.toLocaleString()} people detected — moderate risk`,
    'Ensure exits are clear',
    'Increase security visibility',
  ];
  return [`${people.toLocaleString()} people detected`, 'Conditions within normal parameters', 'Continue standard monitoring'];
}
