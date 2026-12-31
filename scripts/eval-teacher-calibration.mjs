#!/usr/bin/env node
/**
 * Teacher Calibration Evaluation Harness (Phase 6)
 * Evaluates AI scoring against 30 Writing + 30 Speaking samples graded by AECS teachers.
 * Never fabricates teacher scores; explicitly reports BLOCKED if fewer than 30+30 real samples exist.
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const sampleFlag = args.indexOf('--samples');
const samplePath =
  sampleFlag >= 0 && args[sampleFlag + 1]
    ? path.resolve(args[sampleFlag + 1])
    : path.resolve('docs/calibration/samples.json');

if (!fs.existsSync(samplePath)) {
  console.log(
    `BLOCKED: Cannot run teacher calibration (${samplePath} not found). Awaiting 30 writing and 30 speaking teacher-marked samples. AI feedback stays labelled "beta".`,
  );
  process.exit(2);
}

let data;
try {
  data = JSON.parse(fs.readFileSync(samplePath, 'utf8'));
} catch (err) {
  console.error('BLOCKED: Invalid JSON in calibration samples file:', err.message);
  process.exit(2);
}

const writing = Array.isArray(data?.writing) ? data.writing : [];
const speaking = Array.isArray(data?.speaking) ? data.speaking : [];

if (writing.length < 30 || speaking.length < 30) {
  console.log(
    `BLOCKED: Need at least 30 writing and 30 speaking teacher-marked samples (found writing=${writing.length}, speaking=${speaking.length}). AI feedback stays labelled "beta".`,
  );
  process.exit(2);
}

function summarize(rows) {
  let absErr = 0;
  let withinHalfBand = 0;
  for (const r of rows) {
    const t = Number(r.teacherScore);
    const a = Number(r.aiScore);
    if (!Number.isFinite(t) || !Number.isFinite(a)) {
      throw new Error(`Invalid numeric score on sample ${r.id || 'unknown'}`);
    }
    const diff = Math.abs(t - a);
    absErr += diff;
    if (diff <= 0.5) withinHalfBand++;
  }
  const mae = absErr / rows.length;
  const agreePct = Math.round((withinHalfBand / rows.length) * 100);
  return { count: rows.length, mae, agreePct };
}

const wMetrics = summarize(writing);
const sMetrics = summarize(speaking);
console.log(
  `Writing MAE: ${wMetrics.mae.toFixed(3)} (${wMetrics.agreePct}% within 0.5 band across ${wMetrics.count} samples)`,
);
console.log(
  `Speaking MAE: ${sMetrics.mae.toFixed(3)} (${sMetrics.agreePct}% within 0.5 band across ${sMetrics.count} samples)`,
);

if (wMetrics.mae <= 0.75 && sMetrics.mae <= 0.75) {
  console.log('CALIBRATED / PASS: Mean absolute error within 0.75 tolerance.');
  process.exit(0);
} else {
  console.log('NEEDS RECALIBRATION: MAE exceeds 0.75 tolerance; keep "beta" label active.');
  process.exit(1);
}
