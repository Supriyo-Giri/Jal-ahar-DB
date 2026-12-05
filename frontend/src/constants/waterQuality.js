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

export const STATUS_STYLES = {
  safe: {
    label: 'Safe',
    badge:
      'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] dark:bg-[#052E16] dark:text-[#34D399] dark:border-[#065F46]',
    dot: 'bg-[#059669] dark:bg-[#34D399]',
    bar: 'bg-[#059669]',
    accentBorder: 'border-l-4 border-l-[#059669]',
  },
  warning: {
    label: 'Warning',
    badge:
      'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] dark:bg-[#451A03] dark:text-[#FBBF24] dark:border-[#78350F]',
    dot: 'bg-[#D97706] dark:bg-[#FBBF24]',
    bar: 'bg-[#D97706]',
    accentBorder: 'border-l-4 border-l-[#D97706]',
  },
  critical: {
    label: 'Critical',
    badge:
      'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] dark:bg-[#450A0A] dark:text-[#F87171] dark:border-[#7F1D1D]',
    dot: 'bg-[#DC2626] dark:bg-[#F87171]',
    bar: 'bg-[#DC2626]',
    accentBorder: 'border-l-4 border-l-[#DC2626]',
  },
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

export function getParameterStatus(value, rule) {
  if (typeof value !== 'number' || Number.isNaN(value) || !rule) {
    return 'safe';
  }
  const { acceptable, permissible } = rule;
  if (permissible?.min !== undefined && value < permissible.min) return 'critical';
  if (permissible?.max !== undefined && value > permissible.max) return 'critical';
  if (acceptable?.min !== undefined && value < acceptable.min) return 'warning';
  if (acceptable?.max !== undefined && value > acceptable.max) return 'warning';
  return 'safe';
}

export function downloadRecordsCsv(records = [], filename = 'jal-ahar-records.csv') {
  if (!Array.isArray(records) || records.length === 0) return;
  const headers = [
    'record_id',
    'dataset_type',
    'status',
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
      rec.quality?.status || '',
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
