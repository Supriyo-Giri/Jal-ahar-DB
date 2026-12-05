/**
 * Drinking water quality thresholds based on BIS (IS 10500:2012) and WHO guidelines.
 * - acceptable: desirable/guideline limit; exceeding triggers a 'warning' alert.
 * - permissible: maximum permissible limit in absence of alternate source; exceeding triggers a 'critical' alert.
 */
export const WATER_QUALITY_THRESHOLDS = {
  pH: {
    unit: 'pH',
    acceptable: { min: 6.5, max: 8.5 },
    permissible: { min: 6.5, max: 8.5 },
    standard: 'BIS IS 10500:2012 / WHO',
  },
  Turbidity: {
    unit: 'NTU',
    acceptable: { max: 1.0 },
    permissible: { max: 5.0 },
    standard: 'BIS IS 10500:2012',
  },
  TDS: {
    unit: 'mg/L',
    acceptable: { max: 500 },
    permissible: { max: 2000 },
    standard: 'BIS IS 10500:2012',
  },
  EC: {
    unit: 'µS/cm',
    acceptable: { max: 1500 },
    permissible: { max: 3000 },
    standard: 'WHO / BIS guideline',
  },
  Iron: {
    unit: 'mg/L',
    acceptable: { max: 0.3 },
    permissible: { max: 1.0 },
    standard: 'BIS IS 10500:2012 / WHO',
  },
  Copper: {
    unit: 'mg/L',
    acceptable: { max: 0.05 },
    permissible: { max: 1.5 },
    standard: 'BIS IS 10500:2012',
  },
  Hardness: {
    unit: 'mg/L',
    acceptable: { max: 200 },
    permissible: { max: 600 },
    standard: 'BIS IS 10500:2012',
  },
  Chloride: {
    unit: 'mg/L',
    acceptable: { max: 250 },
    permissible: { max: 1000 },
    standard: 'BIS IS 10500:2012',
  },
  Arsenic: {
    unit: 'mg/L',
    acceptable: { max: 0.01 },
    permissible: { max: 0.05 },
    standard: 'BIS IS 10500:2012 / WHO',
  },
};

/**
 * Evaluate a single water record against BIS/WHO thresholds.
 * @param {Record<string, any>} record
 */
export function evaluateWaterQuality(record) {
  const alerts = [];

  for (const [parameter, rule] of Object.entries(WATER_QUALITY_THRESHOLDS)) {
    const value = record?.[parameter];
    if (typeof value !== 'number' || Number.isNaN(value)) {
      continue;
    }

    const { acceptable, permissible, unit, standard } = rule;

    // Check critical (permissible) bounds first
    if (permissible?.min !== undefined && value < permissible.min) {
      alerts.push({
        parameter,
        value,
        unit,
        severity: 'critical',
        limitType: 'permissible_min',
        limit: permissible.min,
        standard,
        message: `${parameter} (${value} ${unit}) is below the permissible minimum of ${permissible.min} ${unit}`,
      });
      continue;
    }

    if (permissible?.max !== undefined && value > permissible.max) {
      alerts.push({
        parameter,
        value,
        unit,
        severity: 'critical',
        limitType: 'permissible_max',
        limit: permissible.max,
        standard,
        message: `${parameter} (${value} ${unit}) exceeds the permissible limit of ${permissible.max} ${unit}`,
      });
      continue;
    }

    // Check warning (acceptable) bounds
    if (acceptable?.min !== undefined && value < acceptable.min) {
      alerts.push({
        parameter,
        value,
        unit,
        severity: 'warning',
        limitType: 'acceptable_min',
        limit: acceptable.min,
        standard,
        message: `${parameter} (${value} ${unit}) is below the acceptable minimum of ${acceptable.min} ${unit}`,
      });
      continue;
    }

    if (acceptable?.max !== undefined && value > acceptable.max) {
      alerts.push({
        parameter,
        value,
        unit,
        severity: 'warning',
        limitType: 'acceptable_max',
        limit: acceptable.max,
        standard,
        message: `${parameter} (${value} ${unit}) exceeds the acceptable limit of ${acceptable.max} ${unit}`,
      });
    }
  }

  const criticalCount = alerts.filter((a) => a.severity === 'critical').length;
  const warningCount = alerts.filter((a) => a.severity === 'warning').length;

  let status = 'safe';
  if (criticalCount > 0) {
    status = 'critical';
  } else if (warningCount > 0) {
    status = 'warning';
  }

  return {
    status,
    isPotable: criticalCount === 0,
    summary: {
      totalAlerts: alerts.length,
      criticalCount,
      warningCount,
    },
    alerts,
  };
}

/**
 * Build a MongoDB $or filter matching any record that violates acceptable or critical limits.
 * @param {'all' | 'warning' | 'critical'} severity
 */
export function buildAlertMongoFilter(severity = 'all') {
  const conditions = [];

  for (const [param, rule] of Object.entries(WATER_QUALITY_THRESHOLDS)) {
    const bound = severity === 'critical' ? rule.permissible : rule.acceptable;
    if (!bound) continue;

    if (bound.min !== undefined) {
      conditions.push({ [param]: { $lt: bound.min } });
    }
    if (bound.max !== undefined) {
      conditions.push({ [param]: { $gt: bound.max } });
    }
  }

  return conditions.length > 0 ? { $or: conditions } : {};
}

