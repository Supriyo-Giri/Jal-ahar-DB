import { generateRecordId } from '../models/WaterRecord.js';

export const PROTOTYPE_SAMPLE_RECORD = {
  pH: 7.68,
  Turbidity: 0.15,
  TDS: 734.48,
  Temperature: 24.65,
  EC: 1350.0,
  Iron: 0.62,
  Copper: 0.3082,
  Hardness: 450.0,
  Chloride: 245.0,
  Arsenic: 0.0428,
  record_id: 'd3aed2ee2cf9637286c7b8ee',
  dataset_type: 'prototype_dummy',
};

function roundTo(value, decimals = 4) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function randomInRange(min, max, decimals = 2) {
  return roundTo(min + Math.random() * (max - min), decimals);
}

/**
 * Generate dummy water quality records matching the Jal-Ahar schema.
 * Always includes PROTOTYPE_SAMPLE_RECORD as the first item when includePrototype is true.
 */
export function generateSeedRecords({
  count = 10,
  datasetType = 'prototype_dummy',
  includePrototype = true,
} = {}) {
  const safeCount = Math.max(1, Math.min(Number(count) || 10, 200));
  const records = [];

  if (includePrototype) {
    records.push({ ...PROTOTYPE_SAMPLE_RECORD, dataset_type: datasetType });
  }

  while (records.length < safeCount) {
    records.push({
      pH: randomInRange(6.2, 8.8, 2),
      Turbidity: randomInRange(0.1, 4.5, 2),
      TDS: randomInRange(180, 1400, 2),
      Temperature: randomInRange(18, 32, 2),
      EC: randomInRange(350, 2200, 1),
      Iron: randomInRange(0.05, 1.2, 2),
      Copper: randomInRange(0.01, 0.8, 4),
      Hardness: randomInRange(80, 650, 1),
      Chloride: randomInRange(30, 500, 1),
      Arsenic: randomInRange(0.001, 0.06, 4),
      record_id: generateRecordId(),
      dataset_type: datasetType,
    });
  }

  return records;
}

