import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Droplets,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  MEASUREMENT_PARAMETERS,
  formatMetric,
  getParameterStatus,
} from '../constants/waterQuality';
import { StatusBadge } from './StatusBadge';

export function OverviewPanel({
  stats,
  thresholds,
  recentAlerts,
  datasetFilter,
  onDatasetFilterChange,
  onSelectDataset,
  onInspectRecord,
  onOpenAlerts,
  onExportSampleCsv,
  onRefresh,
  loading,
  error,
}) {
  const total = stats?.totalRecords ?? 0;
  const compliance = stats?.compliance || {
    safeCount: 0,
    alertCount: 0,
    criticalCount: 0,
    warningOnlyCount: 0,
  };
  const datasets = stats?.datasets || [];
  const parameters = stats?.parameters || {};

  const safePct = total > 0 ? Math.round((compliance.safeCount / total) * 100) : 0;
  const warnPct = total > 0 ? Math.round((compliance.warningOnlyCount / total) * 100) : 0;
  const critPct = total > 0 ? Math.max(0, 100 - safePct - warnPct) : 0;
  const maxDatasetCount = Math.max(1, ...datasets.map((d) => d.count || 0));

  return (
    <div className="space-y-6">
      {/* Scope & Actions Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Analytics & Compliance Overview
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Live BIS (IS 10500:2012) & WHO potability telemetry across all water quality samples.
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
              <span className="text-xs font-medium text-[var(--text-muted)]">Compliance Rate</span>
              <CheckCircle2 className="h-4 w-4 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[#059669] dark:text-[#34D399]">
              {safePct}%
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {compliance.safeCount.toLocaleString()} safe samples
            </p>
          </div>

          <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">Warning Alerts</span>
              <AlertTriangle className="h-4 w-4 text-[#D97706] dark:text-[#FBBF24]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24]">
              {compliance.warningOnlyCount.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {warnPct}% exceed desirable limit
            </p>
          </div>

          <div
            className={`rounded-lg border bg-[var(--bg-surface)] p-4 ${
              compliance.criticalCount > 0
                ? 'border-[#FECACA] dark:border-[#7F1D1D]'
                : 'border-[var(--border-primary)]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">Critical Violations</span>
              <ShieldAlert className="h-4 w-4 text-[#DC2626] dark:text-[#F87171]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[#DC2626] dark:text-[#F87171]">
              {compliance.criticalCount.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {critPct}% non-potable records
            </p>
          </div>
        </div>
      )}

      {/* 2-Column Analytics Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Compliance Stacked Distribution & Dataset Workload Bars */}
        <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-5 space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Potability & Compliance Breakdown
              </h3>
              <span className="text-xs text-[var(--text-muted)]">
                {compliance.alertCount.toLocaleString()} alert records
              </span>
            </div>
            <div
              className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
              role="img"
              aria-label={`Safe ${safePct}%, Warning ${warnPct}%, Critical ${critPct}%`}
            >
              {total > 0 && (
                <>
                  <div
                    style={{ width: `${safePct}%` }}
                    className="bg-[#059669]"
                    title={`Safe: ${compliance.safeCount}`}
                  />
                  <div
                    style={{ width: `${warnPct}%` }}
                    className="bg-[#D97706]"
                    title={`Warning: ${compliance.warningOnlyCount}`}
                  />
                  <div
                    style={{ width: `${critPct}%` }}
                    className="bg-[#DC2626]"
                    title={`Critical: ${compliance.criticalCount}`}
                  />
                </>
              )}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-md bg-[#ECFDF5] px-2.5 py-2 text-[#059669] dark:bg-[#052E16] dark:text-[#34D399]">
                <div className="font-medium">Safe</div>
                <div className="mt-0.5 font-semibold tabular-nums">
                  {compliance.safeCount.toLocaleString()} ({safePct}%)
                </div>
              </div>
              <div className="rounded-md bg-[#FFFBEB] px-2.5 py-2 text-[#B45309] dark:bg-[#451A03] dark:text-[#FBBF24]">
                <div className="font-medium">Warning</div>
                <div className="mt-0.5 font-semibold tabular-nums">
                  {compliance.warningOnlyCount.toLocaleString()} ({warnPct}%)
                </div>
              </div>
              <div className="rounded-md bg-[#FEF2F2] px-2.5 py-2 text-[#DC2626] dark:bg-[#450A0A] dark:text-[#F87171]">
                <div className="font-medium">Critical</div>
                <div className="mt-0.5 font-semibold tabular-nums">
                  {compliance.criticalCount.toLocaleString()} ({critPct}%)
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-[var(--border-primary)] pt-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Dataset Volume
            </div>
            {datasets.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                No datasets recorded yet. Use Seed & Bulk Import to populate samples.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {datasets.map((ds) => {
                  const pct = Math.max(4, Math.round((ds.count / maxDatasetCount) * 100));
                  return (
                    <button
                      key={ds.dataset_type || 'unspecified'}
                      type="button"
                      onClick={() => onSelectDataset(ds.dataset_type)}
                      className="group block w-full text-left"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--text-primary)] group-hover:text-[#2563EB]">
                          {ds.dataset_type || 'unspecified'}
                        </span>
                        <span className="font-mono text-[var(--text-secondary)]">
                          {ds.count.toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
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
        </div>

        {/* Latest Threshold Triage Feed */}
        <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Recent Threshold Violations
            </h3>
            <button
              type="button"
              onClick={onOpenAlerts}
              className="text-xs font-medium text-[#2563EB] hover:underline dark:text-[#60A5FA]"
            >
              Open Alerts Triage →
            </button>
          </div>

          {recentAlerts.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-[var(--border-primary)] bg-[var(--bg-canvas)] p-8 text-center">
              <CheckCircle2 className="mx-auto h-6 w-6 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
              <p className="mt-2 text-xs font-medium text-[var(--text-primary)]">
                No threshold violations detected
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                All sampled water records are within BIS/WHO limits.
              </p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-[var(--border-primary)]">
              {recentAlerts.slice(0, 5).map((rec) => (
                <button
                  key={rec._id || rec.record_id}
                  type="button"
                  onClick={() => onInspectRecord(rec.record_id || rec._id)}
                  className="-mx-2 flex w-full items-start justify-between gap-3 rounded-md px-2 py-3 text-left transition hover:bg-[var(--bg-subtle)]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {rec.record_id || rec._id}
                      </span>
                      <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
                        {rec.dataset_type}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
                      {rec.quality?.alerts?.[0]?.message || 'Threshold exceedance recorded'}
                    </p>
                  </div>
                  <StatusBadge
                    status={rec.quality?.status}
                    alertCount={rec.quality?.summary?.totalAlerts}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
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
            Mean values evaluated against BIS/WHO acceptable limits
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {MEASUREMENT_PARAMETERS.map((param) => {
            const stat = parameters[param.key] || {};
            const rule = thresholds?.[param.key];
            const avgStatus =
              typeof stat.avg === 'number'
                ? getParameterStatus(stat.avg, rule)
                : 'safe';

            const StatusIcon =
              avgStatus === 'critical'
                ? ShieldAlert
                : avgStatus === 'warning'
                  ? AlertTriangle
                  : CheckCircle2;

            const statusColor =
              avgStatus === 'critical'
                ? 'text-[#DC2626] dark:text-[#F87171]'
                : avgStatus === 'warning'
                  ? 'text-[#D97706] dark:text-[#FBBF24]'
                  : 'text-[#059669] dark:text-[#34D399]';

            const cardClass =
              avgStatus === 'critical'
                ? 'border-[#FECACA] bg-[#FEF2F2] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40'
                : avgStatus === 'warning'
                  ? 'border-[#FDE68A] bg-[#FFFBEB] dark:border-[#78350F] dark:bg-[#451A03]/40'
                  : 'border-[var(--border-primary)] bg-[var(--bg-canvas)]';

            return (
              <div key={param.key} className={`rounded-lg border p-3.5 ${cardClass}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {param.label}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                    <StatusIcon className={`h-3 w-3 ${statusColor}`} aria-hidden="true" />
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
