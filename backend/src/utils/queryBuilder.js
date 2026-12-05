import { NUMERIC_MEASUREMENT_FIELDS } from '../models/WaterRecord.js';

const LOWERCASE_FIELD_MAP = new Map(
  NUMERIC_MEASUREMENT_FIELDS.map((field) => [field.toLowerCase(), field])
);

const ALLOWED_SORT_FIELDS = new Set([
  '_id',
  'record_id',
  'dataset_type',
  'createdAt',
  'updatedAt',
  ...NUMERIC_MEASUREMENT_FIELDS,
]);

/**
 * Parse a query value as a finite number, or return null if invalid/absent.
 */
function parseFiniteNumber(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/**
 * Build a MongoDB filter object from Express req.query parameters.
 * Supports:
 * - dataset_type (single value or comma-separated list)
 * - record_id
 * - <Param>_min / <Param>_max (case-insensitive parameter names, e.g., pH_min, tds_max)
 */
export function buildRecordFilter(query = {}) {
  const filter = {};

  if (typeof query.dataset_type === 'string' && query.dataset_type.trim()) {
    const types = query.dataset_type
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    filter.dataset_type = types.length === 1 ? types[0] : { $in: types };
  }

  if (typeof query.record_id === 'string' && query.record_id.trim()) {
    filter.record_id = query.record_id.trim();
  }

  for (const [rawKey, rawVal] of Object.entries(query)) {
    const match = rawKey.match(/^(.+)_(min|max)$/i);
    if (!match) continue;

    const canonicalField = LOWERCASE_FIELD_MAP.get(match[1].toLowerCase());
    if (!canonicalField) continue;

    const num = parseFiniteNumber(rawVal);
    if (num === null) continue;

    const operator = match[2].toLowerCase() === 'min' ? '$gte' : '$lte';
    filter[canonicalField] = {
      ...(filter[canonicalField] || {}),
      [operator]: num,
    };
  }

  return filter;
}

/**
 * Parse pagination and sorting parameters with safe bounds.
 */
export function parsePagination(query = {}) {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 100) : 20;
  const skip = (page - 1) * limit;

  let sortBy = '_id';
  if (typeof query.sortBy === 'string') {
    const requested = query.sortBy.trim();
    const canonicalNumeric = LOWERCASE_FIELD_MAP.get(requested.toLowerCase());
    if (canonicalNumeric) {
      sortBy = canonicalNumeric;
    } else if (ALLOWED_SORT_FIELDS.has(requested)) {
      sortBy = requested;
    }
  }

  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  return {
    page,
    limit,
    skip,
    sort: { [sortBy]: sortOrder },
  };
}

