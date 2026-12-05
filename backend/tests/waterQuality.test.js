import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  WATER_QUALITY_THRESHOLDS,
  buildAlertMongoFilter,
  evaluateWaterQuality,
} from '../src/utils/waterQuality.js';
import { buildRecordFilter, parsePagination } from '../src/utils/queryBuilder.js';
import { PROTOTYPE_SAMPLE_RECORD, generateSeedRecords } from '../src/utils/seedData.js';

describe('evaluateWaterQuality', () => {
  it('flags acceptable exceedances in the prototype sample record as warning', () => {
    const result = evaluateWaterQuality(PROTOTYPE_SAMPLE_RECORD);
    assert.equal(result.status, 'warning');
    assert.equal(result.isPotable, true);
    assert.equal(result.summary.criticalCount, 0);
    assert.equal(result.summary.warningCount, 5);

    const flaggedParams = result.alerts.map((a) => a.parameter).sort();
    assert.deepEqual(flaggedParams, ['Arsenic', 'Copper', 'Hardness', 'Iron', 'TDS']);
  });

  it('marks record safe when all parameters are within acceptable limits', () => {
    const safeSample = {
      pH: 7.2,
      Turbidity: 0.4,
      TDS: 320,
      Temperature: 22,
      EC: 600,
      Iron: 0.1,
      Copper: 0.02,
      Hardness: 150,
      Chloride: 100,
      Arsenic: 0.005,
    };

    const result = evaluateWaterQuality(safeSample);
    assert.equal(result.status, 'safe');
    assert.equal(result.isPotable, true);
    assert.equal(result.alerts.length, 0);
  });

  it('marks record critical and non-potable when permissible limits are exceeded', () => {
    const unsafeSample = {
      ...PROTOTYPE_SAMPLE_RECORD,
      pH: 5.5,
      Arsenic: 0.08,
    };

    const result = evaluateWaterQuality(unsafeSample);
    assert.equal(result.status, 'critical');
    assert.equal(result.isPotable, false);
    assert.equal(result.summary.criticalCount, 2);
  });
});

describe('queryBuilder', () => {
  it('builds MongoDB filters for dataset_type and case-insensitive numeric ranges', () => {
    const filter = buildRecordFilter({
      dataset_type: 'prototype_dummy,field_v1',
      ph_min: '6.5',
      pH_max: '8.5',
      tds_max: '1000',
      invalid_min: 'abc',
    });

    assert.deepEqual(filter, {
      dataset_type: { $in: ['prototype_dummy', 'field_v1'] },
      pH: { $gte: 6.5, $lte: 8.5 },
      TDS: { $lte: 1000 },
    });
  });

  it('clamps pagination bounds and maps sortBy safely', () => {
    const { page, limit, skip, sort } = parsePagination({
      page: '2',
      limit: '500',
      sortBy: 'arsenic',
      sortOrder: 'asc',
    });

    assert.equal(page, 2);
    assert.equal(limit, 100);
    assert.equal(skip, 100);
    assert.deepEqual(sort, { Arsenic: 1 });
  });
});

describe('thresholds & seed helpers', () => {
  it('builds non-empty alert filters', () => {
    const allAlerts = buildAlertMongoFilter('all');
    const criticalAlerts = buildAlertMongoFilter('critical');
    assert.ok(Array.isArray(allAlerts.$or) && allAlerts.$or.length > 0);
    assert.ok(Array.isArray(criticalAlerts.$or) && criticalAlerts.$or.length > 0);
    assert.ok(WATER_QUALITY_THRESHOLDS.Arsenic.permissible.max === 0.05);
  });

  it('generates requested count of seed records including prototype sample', () => {
    const records = generateSeedRecords({ count: 5 });
    assert.equal(records.length, 5);
    assert.equal(records[0].record_id, PROTOTYPE_SAMPLE_RECORD.record_id);
  });
});

