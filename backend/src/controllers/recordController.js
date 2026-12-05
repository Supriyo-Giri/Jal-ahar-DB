import mongoose from 'mongoose';
import WaterRecord, { NUMERIC_MEASUREMENT_FIELDS } from '../models/WaterRecord.js';
import { ApiError } from '../middleware/errorHandler.js';
import { buildRecordFilter, parsePagination } from '../utils/queryBuilder.js';
import { generateSeedRecords } from '../utils/seedData.js';
import {
  WATER_QUALITY_THRESHOLDS,
  buildAlertMongoFilter,
  evaluateWaterQuality,
} from '../utils/waterQuality.js';

function buildIdLookupQuery(id) {
  if (mongoose.isValidObjectId(id)) {
    return { $or: [{ _id: id }, { record_id: id }] };
  }
  return { record_id: id };
}

function toPlainRecord(doc) {
  return typeof doc?.toObject === 'function' ? doc.toObject() : doc;
}

function attachQualityIfRequested(doc, includeQuality) {
  const plain = toPlainRecord(doc);
  if (!includeQuality) return plain;
  return {
    ...plain,
    quality: evaluateWaterQuality(plain),
  };
}

function sanitizeUpdatePayload(body = {}) {
  const allowedFields = new Set([
    ...NUMERIC_MEASUREMENT_FIELDS,
    'record_id',
    'dataset_type',
  ]);
  const sanitized = {};

  for (const [key, value] of Object.entries(body)) {
    if (allowedFields.has(key)) {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export function createRecordController(Model = WaterRecord) {
  return {
    /**
     * GET /api/records
     * Paginated list with filtering and sorting.
     */
    async listRecords(req, res) {
      const filter = buildRecordFilter(req.query);
      const { page, limit, skip, sort } = parsePagination(req.query);
      const includeQuality = req.query.includeQuality === 'true';

      const [records, total] = await Promise.all([
        Model.find(filter).sort(sort).skip(skip).limit(limit).lean(),
        Model.countDocuments(filter),
      ]);

      const data = includeQuality
        ? records.map((rec) => attachQualityIfRequested(rec, true))
        : records;

      res.json({
        success: true,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
        data,
      });
    },

    /**
     * GET /api/records/:id
     * Fetch a single record by MongoDB _id or record_id.
     */
    async getRecordById(req, res) {
      const record = await Model.findOne(buildIdLookupQuery(req.params.id)).lean();
      if (!record) {
        throw new ApiError(404, `Water record '${req.params.id}' not found`);
      }

      const includeQuality = req.query.includeQuality !== 'false';
      res.json({
        success: true,
        data: attachQualityIfRequested(record, includeQuality),
      });
    },

    /**
     * POST /api/records
     * Create a single water quality record.
     */
    async createRecord(req, res) {
      const payload = sanitizeUpdatePayload(req.body);
      const created = await Model.create(payload);

      res.status(201).json({
        success: true,
        data: attachQualityIfRequested(created, true),
      });
    },

    /**
     * PUT /api/records/:id
     * Full update/replacement of measurement fields by _id or record_id.
     */
    async replaceRecord(req, res) {
      const payload = sanitizeUpdatePayload(req.body);
      const missingFields = NUMERIC_MEASUREMENT_FIELDS.filter(
        (field) => payload[field] === undefined
      );

      if (missingFields.length > 0) {
        throw new ApiError(400, 'PUT requires all measurement fields', {
          missingFields,
        });
      }

      const updated = await Model.findOneAndUpdate(
        buildIdLookupQuery(req.params.id),
        { $set: payload },
        { new: true, runValidators: true }
      ).lean();

      if (!updated) {
        throw new ApiError(404, `Water record '${req.params.id}' not found`);
      }

      res.json({
        success: true,
        data: attachQualityIfRequested(updated, true),
      });
    },

    /**
     * PATCH /api/records/:id
     * Partial update of provided fields by _id or record_id.
     */
    async updateRecord(req, res) {
      const payload = sanitizeUpdatePayload(req.body);
      if (Object.keys(payload).length === 0) {
        throw new ApiError(400, 'No valid updatable fields provided');
      }

      const updated = await Model.findOneAndUpdate(
        buildIdLookupQuery(req.params.id),
        { $set: payload },
        { new: true, runValidators: true }
      ).lean();

      if (!updated) {
        throw new ApiError(404, `Water record '${req.params.id}' not found`);
      }

      res.json({
        success: true,
        data: attachQualityIfRequested(updated, true),
      });
    },

    /**
     * DELETE /api/records/:id
     * Delete a record by _id or record_id.
     */
    async deleteRecord(req, res) {
      const deleted = await Model.findOneAndDelete(
        buildIdLookupQuery(req.params.id)
      ).lean();

      if (!deleted) {
        throw new ApiError(404, `Water record '${req.params.id}' not found`);
      }

      res.json({
        success: true,
        message: 'Water record deleted',
        data: deleted,
      });
    },

    /**
     * POST /api/records/bulk
     * Bulk insert an array of records (or { records: [...], ordered: false }).
     */
    async bulkInsertRecords(req, res) {
      const isArrayBody = Array.isArray(req.body);
      const rawRecords = isArrayBody ? req.body : req.body?.records;

      if (!Array.isArray(rawRecords) || rawRecords.length === 0) {
        throw new ApiError(
          400,
          'Request body must be a non-empty array or { records: [...] }'
        );
      }

      if (rawRecords.length > 1000) {
        throw new ApiError(400, 'Bulk insert is limited to 1000 records per request');
      }

      const ordered =
        req.query.ordered === 'true' || req.body?.ordered === true;
      const sanitized = rawRecords.map((item) => sanitizeUpdatePayload(item));

      const inserted = await Model.insertMany(sanitized, { ordered });

      res.status(201).json({
        success: true,
        insertedCount: inserted.length,
        data: inserted,
      });
    },

    /**
     * POST /api/records/seed
     * Seed dummy prototype records (skipping duplicate record_id conflicts).
     */
    async seedRecords(req, res) {
      const count = req.body?.count ?? req.query.count ?? 10;
      const datasetType =
        req.body?.dataset_type ?? req.query.dataset_type ?? 'prototype_dummy';
      const includePrototype = req.body?.includePrototype !== false;

      const candidates = generateSeedRecords({
        count,
        datasetType,
        includePrototype,
      });

      const existing = await Model.find(
        { record_id: { $in: candidates.map((c) => c.record_id) } },
        { record_id: 1 }
      ).lean();
      const existingIds = new Set(existing.map((doc) => doc.record_id));
      const toInsert = candidates.filter((c) => !existingIds.has(c.record_id));

      const inserted =
        toInsert.length > 0
          ? await Model.insertMany(toInsert, { ordered: false })
          : [];

      res.status(201).json({
        success: true,
        insertedCount: inserted.length,
        skippedCount: candidates.length - inserted.length,
        data: inserted,
      });
    },

    /**
     * GET /api/records/alerts
     * List records exceeding BIS/WHO acceptable or permissible thresholds.
     */
    async listAlerts(req, res) {
      const requestedSeverity = req.query.severity;
      const baseFilter = buildRecordFilter(req.query);
      const conditions = [];

      if (Object.keys(baseFilter).length > 0) {
        conditions.push(baseFilter);
      }

      if (requestedSeverity === 'critical') {
        conditions.push(buildAlertMongoFilter('critical'));
      } else if (requestedSeverity === 'warning') {
        conditions.push(buildAlertMongoFilter('all'));
        conditions.push({ $nor: [buildAlertMongoFilter('critical')] });
      } else {
        conditions.push(buildAlertMongoFilter('all'));
      }

      const combinedFilter =
        conditions.length === 1 ? conditions[0] : { $and: conditions };

      const { page, limit, skip, sort } = parsePagination(req.query);

      const [records, total] = await Promise.all([
        Model.find(combinedFilter).sort(sort).skip(skip).limit(limit).lean(),
        Model.countDocuments(combinedFilter),
      ]);

      const evaluated = records.map((rec) =>
        attachQualityIfRequested(rec, true)
      );

      res.json({
        success: true,
        severityFilter: requestedSeverity || 'all',
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
        data: evaluated,
      });
    },

    /**
     * GET /api/records/stats
     * Aggregate summary statistics (min, max, avg) and alert counts.
     */
    async getStats(req, res) {
      const filter = buildRecordFilter(req.query);

      const groupStage = {
        _id: null,
        totalRecords: { $sum: 1 },
      };

      for (const field of NUMERIC_MEASUREMENT_FIELDS) {
        groupStage[`${field}_min`] = { $min: `$${field}` };
        groupStage[`${field}_max`] = { $max: `$${field}` };
        groupStage[`${field}_avg`] = { $avg: `$${field}` };
      }

      const [aggResult, byDataset, warningOrCriticalCount, criticalCount] =
        await Promise.all([
          Model.aggregate([
            { $match: filter },
            { $group: groupStage },
          ]),
          Model.aggregate([
            { $match: filter },
            { $group: { _id: '$dataset_type', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ]),
          Model.countDocuments({
            ...filter,
            ...buildAlertMongoFilter('all'),
          }),
          Model.countDocuments({
            ...filter,
            ...buildAlertMongoFilter('critical'),
          }),
        ]);

      const rawStats = aggResult[0] || { totalRecords: 0 };
      const parameters = {};

      for (const field of NUMERIC_MEASUREMENT_FIELDS) {
        const minVal = rawStats[`${field}_min`];
        const maxVal = rawStats[`${field}_max`];
        const avgVal = rawStats[`${field}_avg`];
        parameters[field] = {
          min: minVal ?? null,
          max: maxVal ?? null,
          avg: typeof avgVal === 'number' ? Number(avgVal.toFixed(4)) : null,
          unit: WATER_QUALITY_THRESHOLDS[field]?.unit ?? '°C',
        };
      }

      const totalRecords = rawStats.totalRecords || 0;
      res.json({
        success: true,
        data: {
          totalRecords,
          compliance: {
            safeCount: Math.max(0, totalRecords - warningOrCriticalCount),
            alertCount: warningOrCriticalCount,
            criticalCount,
            warningOnlyCount: Math.max(
              0,
              warningOrCriticalCount - criticalCount
            ),
          },
          datasets: byDataset.map((d) => ({
            dataset_type: d._id,
            count: d.count,
          })),
          parameters,
        },
      });
    },

    /**
     * GET /api/records/thresholds
     * Return BIS/WHO water quality thresholds reference.
     */
    async getThresholds(_req, res) {
      res.json({
        success: true,
        data: WATER_QUALITY_THRESHOLDS,
      });
    },
  };
}
