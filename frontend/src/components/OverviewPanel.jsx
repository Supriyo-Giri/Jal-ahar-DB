import {
  Activity,
  Database,
  Download,
  Droplets,
  FlaskConical,
  RefreshCw,
} from 'lucide-react';
import { MEASUREMENT_PARAMETERS, formatMetric } from '../constants/waterQuality';

export function OverviewPanel({
  stats,
  datasetFilter,
  onDatasetFilterChange,
  onSelectDataset,
  onExportSampleCsv,
  onRefresh,
  loading,
  error,
}) {
  const total = stats?.totalRecords ?? 0;
  const datasets = stats?.datasets || [];
  const parameters = stats?.parameters || {};
  const maxDatasetCount = Math.max(1, ...datasets.map((d) => d.count || 0));

  return (
    <div className="space-y-6">
      {/* Scope & Actions Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Analytics & Telemetry Overview
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Aggregated water quality measurements and dataset distribution across MongoDB records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={datasetFilter}
            onChange={(e) => onDatasetFilterChange(e.target.value)}
            aria-label="Filter analytics by dataset_type"
            placeholder="Filter by dataset_type..."
            className="h-9 w-48 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          {datasetFilter && (
            <button
              type="button"
              onClick={() => onDatasetFilterChange('')}
              className="h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onExportSampleCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[var(--text-secondary)] ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#DC2626] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]">
          <span>Failed to load analytics: {error}</span>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-md border border-current bg-transparent px-3 py-1 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4-Card KPI Summary Row */}
      {loading && !stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">Total Samples</span>
              <Droplets className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {total.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Across {datasets.length} dataset{datasets.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">Active Datasets</span>
              <Database className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {datasets.length}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Grouped by dataset_type
            </p>
          </div>

          <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">Mean pH</span>
              <FlaskConical className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {formatMetric(parameters.pH?.avg, 2)}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Range {formatMetric(parameters.pH?.min, 2)} – {formatMetric(parameters.pH?.max, 2)} pH
            </p>
          </div>

          <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">Mean TDS</span>
              <Activity className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {formatMetric(parameters.TDS?.avg, 2)} <span className="text-sm font-normal text-[var(--text-muted)]">mg/L</span>
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Range {formatMetric(parameters.TDS?.min, 1)} – {formatMetric(parameters.TDS?.max, 1)} mg/L
            </p>
          </div>
        </div>
      )}

      {/* Dataset Volume Distribution */}
      <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            Dataset Volume Breakdown
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Click a dataset to inspect its records
          </span>
        </div>

        {datasets.length === 0 ? (
          <p className="mt-3 text-xs text-[var(--text-muted)]">
            No datasets recorded yet. Use Seed & Bulk Import to populate samples.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {datasets.map((ds) => {
              const pct = Math.max(4, Math.round((ds.count / maxDatasetCount) * 100));
              return (
                <button
                  key={ds.dataset_type || 'unspecified'}
                  type="button"
                  onClick={() => onSelectDataset(ds.dataset_type)}
                  className="group block rounded-md border border-[var(--border-primary)] bg-[var(--bg-canvas)] p-3 text-left transition hover:border-[var(--border-strong)]"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)] group-hover:text-[#2563EB]">
                      {ds.dataset_type || 'unspecified'}
                    </span>
                    <span className="font-mono text-[var(--text-secondary)]">
                      {ds.count.toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-[#2563EB] transition-all group-hover:bg-[#3B82F6]"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Parameter Aggregate Telemetry Grid */}
      <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Parameter Telemetry Summary (Min / Avg / Max)
            </h3>
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Aggregated across {total.toLocaleString()} matching records
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {MEASUREMENT_PARAMETERS.map((param) => {
            const stat = parameters[param.key] || {};
            return (
              <div
                key={param.key}
                className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-canvas)] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {param.label}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {stat.unit || param.unit}
                  </span>
                </div>
                <p className="mt-2 text-xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {formatMetric(stat.avg, param.decimals)}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums text-[var(--text-secondary)]">
                  <span>Min {formatMetric(stat.min, param.decimals)}</span>
                  <span>Max {formatMetric(stat.max, param.decimals)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
