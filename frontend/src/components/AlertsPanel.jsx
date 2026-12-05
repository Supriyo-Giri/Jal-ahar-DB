import { AlertTriangle, Eye, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';
import { formatMetric } from '../constants/waterQuality';
import { StatusBadge } from './StatusBadge';

const SEVERITY_TABS = [
  { id: 'all', label: 'All Alerts' },
  { id: 'critical', label: 'Critical Only' },
  { id: 'warning', label: 'Warning Only' },
];

export function AlertsPanel({
  alertsData,
  severity,
  onSeverityChange,
  datasetFilter,
  onDatasetFilterChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderChange,
  page,
  onPageChange,
  onInspectRecord,
  onEditRecord,
  onDeleteRecord,
  onRefresh,
  loading,
  error,
}) {
  const records = alertsData?.data || [];
  const pagination = alertsData?.pagination || {
    total: 0,
    page: 1,
    totalPages: 1,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Alerts Triage
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Review records exceeding BIS IS 10500:2012 or WHO drinking water thresholds.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-[var(--text-secondary)] ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh Alerts
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="inline-flex rounded-md border border-[var(--border-primary)] bg-[var(--bg-subtle)] p-0.5"
          role="tablist"
          aria-label="Alert severity filter"
        >
          {SEVERITY_TABS.map((tab) => {
            const active = severity === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSeverityChange(tab.id)}
                className={`h-8 rounded px-3 text-xs font-medium transition ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={datasetFilter}
            onChange={(e) => onDatasetFilterChange(e.target.value)}
            aria-label="Filter alerts by dataset_type"
            placeholder="dataset_type (comma-separated)"
            className="h-9 w-56 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <select
            aria-label="Sort alerts by"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value)}
            className="h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
          >
            <option value="_id">Sort: Latest (_id)</option>
            <option value="Arsenic">Sort: Arsenic</option>
            <option value="TDS">Sort: TDS</option>
            <option value="pH">Sort: pH</option>
            <option value="Iron">Sort: Iron</option>
            <option value="Turbidity">Sort: Turbidity</option>
            <option value="Hardness">Sort: Hardness</option>
          </select>
          <select
            aria-label="Sort order"
            value={sortOrder}
            onChange={(e) => onSortOrderChange(e.target.value)}
            className="h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
          >
            <option value="desc">Desc</option>
            <option value="asc">Asc</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#DC2626] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]">
          <span>Failed to load alerts: {error}</span>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-md border border-current px-3 py-1 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Triage Cards */}
      {loading && records.length === 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)]" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center">
          <AlertTriangle className="mx-auto h-7 w-7 text-[var(--text-muted)]" aria-hidden="true" />
          <h3 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
            No matching threshold alerts
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Switch the severity tab or clear your dataset filter to view other alerts.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {records.map((rec) => {
            const quality = rec.quality;
            const alerts = quality?.alerts || [];
            return (
              <article
                key={rec._id || rec.record_id}
                className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4 transition hover:border-[var(--border-strong)]"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        status={quality?.status}
                        alertCount={quality?.summary?.totalAlerts}
                      />
                      <button
                        type="button"
                        onClick={() => onInspectRecord(rec.record_id || rec._id)}
                        className="font-mono text-xs font-semibold text-[#2563EB] hover:underline dark:text-[#60A5FA]"
                      >
                        {rec.record_id}
                      </button>
                      <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                        {rec.dataset_type}
                      </span>
                      {quality && (
                        <span
                          className={`text-xs font-medium ${
                            quality.isPotable
                              ? 'text-[#B45309] dark:text-[#FBBF24]'
                              : 'text-[#DC2626] dark:text-[#F87171]'
                          }`}
                        >
                          {quality.isPotable ? 'Potable with caution' : 'Non-potable'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      pH {formatMetric(rec.pH)} · TDS {formatMetric(rec.TDS)} mg/L · Arsenic{' '}
                      {formatMetric(rec.Arsenic, 4)} mg/L · Iron {formatMetric(rec.Iron, 3)} mg/L ·
                      Hardness {formatMetric(rec.Hardness)} mg/L
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onInspectRecord(rec.record_id || rec._id)}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditRecord(rec)}
                      className="h-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(rec)}
                      aria-label={`Delete record ${rec.record_id}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {alerts.length > 0 && (
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {alerts.map((alert, idx) => (
                      <div
                        key={`${alert.parameter}-${idx}`}
                        className={`flex items-start gap-2 rounded-md border p-2.5 text-xs ${
                          alert.severity === 'critical'
                            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#FCA5A5]'
                            : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] dark:border-[#78350F] dark:bg-[#451A03] dark:text-[#FDE68A]'
                        }`}
                      >
                        {alert.severity === 'critical' ? (
                          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626] dark:text-[#F87171]" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706] dark:text-[#FBBF24]" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold">
                            {alert.parameter}: {alert.value} {alert.unit}
                          </div>
                          <div className="text-[11px] opacity-90">{alert.message}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <span>
          Page <strong className="text-[var(--text-primary)]">{pagination.page}</strong> of{' '}
          <strong className="text-[var(--text-primary)]">{pagination.totalPages}</strong> ·{' '}
          <strong className="text-[var(--text-primary)]">{pagination.total.toLocaleString()}</strong>{' '}
          alert records
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(page - 1)}
            className="h-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= pagination.totalPages || loading}
            onClick={() => onPageChange(page + 1)}
            className="h-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
