import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import WaterRecord, { NUMERIC_MEASUREMENT_FIELDS } from '../src/models/WaterRecord.js';
import { PROTOTYPE_SAMPLE_RECORD } from '../src/utils/seedData.js';

/**
 * Lightweight in-memory Model double backed by Mongoose's real schema validation
 * so all HTTP endpoints, validation rules, filters, and quality alerts can be
 * tested deterministically without requiring an external MongoDB instance.
 */
function createInMemoryWaterRecordModel() {
  let store = [];

  function matchesCondition(docValue, cond) {
    if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof mongoose.Types.ObjectId)) {
      if ('$in' in cond) return cond.$in.includes(docValue);
      if ('$gte' in cond && !(docValue >= cond.$gte)) return false;
      if ('$lte' in cond && !(docValue <= cond.$lte)) return false;
      if ('$gt' in cond && !(docValue > cond.$gt)) return false;
      if ('$lt' in cond && !(docValue < cond.$lt)) return false;
      return true;
    }
    return String(docValue) === String(cond);
  }

  function matchesFilter(doc, filter = {}) {
    for (const [key, val] of Object.entries(filter)) {
      if (key === '$and') {
        if (!val.every((sub) => matchesFilter(doc, sub))) return false;
      } else if (key === '$or') {
        if (!val.some((sub) => matchesFilter(doc, sub))) return false;
      } else if (key === '$nor') {
        if (val.some((sub) => matchesFilter(doc, sub))) return false;
      } else if (!matchesCondition(doc[key], val)) {
        return false;
      }
    }
    return true;
  }

  function validateWithMongoose(data) {
    const doc = new WaterRecord(data);
    const err = doc.validateSync();
    if (err) throw err;
    return doc.toObject();
  }

  function makeCursor(items) {
    let result = [...items];
    const cursor = {
      sort(sortObj = {}) {
        const [[field, dir]] = Object.entries(sortObj);
        if (field) {
          result.sort((a, b) => {
            if (a[field] < b[field]) return dir === 1 ? -1 : 1;
            if (a[field] > b[field]) return dir === 1 ? 1 : -1;
            return 0;
          });
        }
        return cursor;
      },
      skip(n) {
        result = result.slice(n);
        return cursor;
      },
      limit(n) {
        result = result.slice(0, n);
        return cursor;
      },
      lean() {
        return Promise.resolve(result.map((d) => ({ ...d, _id: String(d._id) })));
      },
    };
    return cursor;
  }

  return {
    reset(seed = []) {
      store = seed.map((item) => validateWithMongoose(item));
    },
    find(filter = {}) {
      return makeCursor(store.filter((d) => matchesFilter(d, filter)));
    },
    async countDocuments(filter = {}) {
      return store.filter((d) => matchesFilter(d, filter)).length;
    },
    findOne(filter = {}) {
      const found = store.find((d) => matchesFilter(d, filter)) || null;
      return {
        lean: async () => (found ? { ...found, _id: String(found._id) } : null),
      };
    },
    async create(payload) {
      const doc = validateWithMongoose(payload);
      if (store.some((d) => d.record_id === doc.record_id)) {
        const dupErr = new Error('Duplicate key');
        dupErr.code = 11000;
        dupErr.keyValue = { record_id: doc.record_id };
        throw dupErr;
      }
      store.push(doc);
      return { ...doc, _id: String(doc._id) };
    },
    findOneAndUpdate(filter, update) {
      const idx = store.findIndex((d) => matchesFilter(d, filter));
      if (idx === -1) {
        return { lean: async () => null };
      }
      const merged = { ...store[idx], ...(update.$set || {}) };
      const validated = validateWithMongoose(merged);
      validated._id = store[idx]._id;
      store[idx] = validated;
      return {
        lean: async () => ({ ...validated, _id: String(validated._id) }),
      };
    },
    findOneAndDelete(filter) {
      const idx = store.findIndex((d) => matchesFilter(d, filter));
      if (idx === -1) {
        return { lean: async () => null };
      }
      const [removed] = store.splice(idx, 1);
      return {
        lean: async () => ({ ...removed, _id: String(removed._id) }),
      };
    },
    async insertMany(items) {
      const inserted = [];
      for (const item of items) {
        const doc = await this.create(item);
        inserted.push(doc);
      }
      return inserted;
    },
    async aggregate(pipeline) {
      let current = [...store];
      for (const stage of pipeline) {
        if (stage.$match) {
          current = current.filter((d) => matchesFilter(d, stage.$match));
        } else if (stage.$group) {
          const groupSpec = stage.$group;
          if (groupSpec._id === null) {
            const out = { _id: null, totalRecords: current.length };
            for (const field of NUMERIC_MEASUREMENT_FIELDS) {
              const vals = current.map((d) => d[field]).filter((v) => typeof v === 'number');
              out[`${field}_min`] = vals.length ? Math.min(...vals) : null;
              out[`${field}_max`] = vals.length ? Math.max(...vals) : null;
              out[`${field}_avg`] = vals.length
                ? vals.reduce((acc, v) => acc + v, 0) / vals.length
                : null;
            }
            current = [out];
          } else {
            const groups = new Map();
            for (const doc of current) {
              const key = doc.dataset_type;
              groups.set(key, (groups.get(key) || 0) + 1);
            }
            current = Array.from(groups.entries()).map(([k, count]) => ({
              _id: k,
              count,
            }));
          }
        } else if (stage.$sort) {
          current.sort((a, b) => b.count - a.count);
        }
      }
      return current;
    },
  };
}

describe('Jal-Ahar REST API endpoints', () => {
  const model = createInMemoryWaterRecordModel();
  const app = createApp({ model, enableLogging: false });

  beforeEach(() => {
    model.reset([
      {
        _id: new mongoose.Types.ObjectId('6b145d3130d1fff813449b98'),
        ...PROTOTYPE_SAMPLE_RECORD,
      },
    ]);
  });

  it('GET /health returns ok status', async () => {
    const res = await request(app).get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('GET /api/records returns paginated records and supports range filters', async () => {
    const res = await request(app).get(
      '/api/records?dataset_type=prototype_dummy&pH_min=7.0&includeQuality=true'
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.pagination.total, 1);
    assert.equal(res.body.data[0].record_id, 'd3aed2ee2cf9637286c7b8ee');
    assert.equal(res.body.data[0].quality.status, 'warning');
  });

  it('GET /api/records/:id resolves by both MongoDB _id and record_id', async () => {
    const byObjectId = await request(app).get('/api/records/6b145d3130d1fff813449b98');
    assert.equal(byObjectId.status, 200);
    assert.equal(byObjectId.body.data.pH, 7.68);

    const byRecordId = await request(app).get('/api/records/d3aed2ee2cf9637286c7b8ee');
    assert.equal(byRecordId.status, 200);
    assert.equal(byRecordId.body.data._id, '6b145d3130d1fff813449b98');
  });

  it('POST /api/records validates input and creates a record', async () => {
    const invalid = await request(app).post('/api/records').send({ pH: 19 });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.error, 'Validation failed');

    const created = await request(app).post('/api/records').send({
      pH: 7.1,
      Turbidity: 0.2,
      TDS: 280,
      Temperature: 23.5,
      EC: 520,
      Iron: 0.1,
      Copper: 0.02,
      Hardness: 120,
      Chloride: 80,
      Arsenic: 0.004,
      dataset_type: 'field_sensor',
    });

    assert.equal(created.status, 201);
    assert.equal(created.body.data.quality.status, 'safe');
    assert.ok(created.body.data.record_id);
  });

  it('PATCH, PUT, and DELETE /api/records/:id update and remove records', async () => {
    const patchRes = await request(app)
      .patch('/api/records/d3aed2ee2cf9637286c7b8ee')
      .send({ Arsenic: 0.09 });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.quality.status, 'critical');

    const badPut = await request(app)
      .put('/api/records/d3aed2ee2cf9637286c7b8ee')
      .send({ pH: 7.0 });
    assert.equal(badPut.status, 400);

    const deleteRes = await request(app).delete('/api/records/d3aed2ee2cf9637286c7b8ee');
    assert.equal(deleteRes.status, 200);

    const afterDelete = await request(app).get('/api/records/d3aed2ee2cf9637286c7b8ee');
    assert.equal(afterDelete.status, 404);
  });

  it('POST /api/records/bulk and /seed insert records cleanly', async () => {
    const bulkRes = await request(app)
      .post('/api/records/bulk')
      .send([
        {
          ...PROTOTYPE_SAMPLE_RECORD,
          record_id: 'custom_bulk_001',
          TDS: 300,
          Iron: 0.1,
          Copper: 0.01,
          Hardness: 120,
          Arsenic: 0.002,
        },
      ]);
    assert.equal(bulkRes.status, 201);
    assert.equal(bulkRes.body.insertedCount, 1);

    const seedRes = await request(app)
      .post('/api/records/seed')
      .send({ count: 3 });
    assert.equal(seedRes.status, 201);
    assert.equal(seedRes.body.insertedCount, 2);
    assert.equal(seedRes.body.skippedCount, 1);
  });

  it('GET /api/records/alerts and /stats and /thresholds return analytics', async () => {
    const alertsRes = await request(app).get('/api/records/alerts?severity=warning');
    assert.equal(alertsRes.status, 200);
    assert.equal(alertsRes.body.data.length, 1);

    const statsRes = await request(app).get('/api/records/stats');
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data.totalRecords, 1);
    assert.equal(statsRes.body.data.compliance.warningOnlyCount, 1);
    assert.equal(statsRes.body.data.parameters.pH.avg, 7.68);

    const thresholdsRes = await request(app).get('/api/records/thresholds');
    assert.equal(thresholdsRes.status, 200);
    assert.equal(thresholdsRes.body.data.Arsenic.acceptable.max, 0.01);
  });
});

