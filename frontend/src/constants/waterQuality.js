export const MEASUREMENT_PARAMETERS = [
  { key: 'pH', label: 'pH', unit: 'pH', step: '0.01', min: 0, max: 14, decimals: 2 },
  { key: 'Turbidity', label: 'Turbidity', unit: 'NTU', step: '0.01', min: 0, decimals: 2 },
  { key: 'TDS', label: 'TDS', unit: 'mg/L', step: '0.01', min: 0, decimals: 2 },
  { key: 'Temperature', label: 'Temperature', unit: '°C', step: '0.1', decimals: 2 },
  { key: 'EC', label: 'EC', unit: 'µS/cm', step: '0.1', min: 0, decimals: 1 },
  { key: 'Iron', label: 'Iron', unit: 'mg/L', step: '0.01', min: 0, decimals: 3 },
  { key: 'Copper', label: 'Copper', unit: 'mg/L', step: '0.001', min: 0, decimals: 4 },
  { key: 'Hardness', label: 'Hardness', unit: 'mg/L', step: '0.1', min: 0, decimals: 1 },
  { key: 'Chloride', label: 'Chloride', unit: 'mg/L', step: '0.1', min: 0, decimals: 1 },
  { key: 'Arsenic', label: 'Arsenic', unit: 'mg/L', step: '0.0001', min: 0, decimals: 4 },
];

export const SAMPLE_RECORD_TEMPLATE = {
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
  record_id: '',
  dataset_type: 'prototype_dummy',
};

export function formatMetric(value, decimals = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  const num = Number(value);
  return Number.isInteger(num) ? String(num) : num.toFixed(decimals).replace(/\.?0+$/, '');
}

export function formatThresholdBound(bound, unit) {
  if (!bound) return '—';
  if (bound.min !== undefined && bound.max !== undefined) {
    return `${bound.min} – ${bound.max} ${unit}`;
  }
  if (bound.max !== undefined) {
    return `≤ ${bound.max} ${unit}`;
  }
  if (bound.min !== undefined) {
    return `≥ ${bound.min} ${unit}`;
  }
  return '—';
}

export function downloadRecordsCsv(records = [], filename = 'jal-ahar-records.csv') {
  if (!Array.isArray(records) || records.length === 0) return;
  const headers = [
    'record_id',
    'dataset_type',
    ...MEASUREMENT_PARAMETERS.map((p) => p.key),
    'createdAt',
  ];

  const escapeCell = (val) => {
    const str = val === undefined || val === null ? '' : String(val);
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };

  const rows = records.map((rec) =>
    [
      rec.record_id || rec._id,
      rec.dataset_type,
      ...MEASUREMENT_PARAMETERS.map((p) => rec[p.key]),
      rec.createdAt || '',
    ]
      .map(escapeCell)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
