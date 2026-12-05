import { AlertTriangle, BookOpen, RefreshCw, ShieldAlert } from 'lucide-react';
import { formatThresholdBound } from '../constants/waterQuality';

export function ThresholdsPanel({ thresholds, loading, error, onRefresh }) {
  const entries = Object.entries(thresholds || {});

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            BIS / WHO Water Quality Thresholds
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Standard compliance rules evaluated by the backend across every water record.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-[var(--text-secondary)] ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Reload Reference
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#DC2626] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]">
          <span>Failed to load thresholds: {error}</span>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-md border border-current px-3 py-1 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)]">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-primary)] text-left text-sm">
            <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th scope="col" className="px-5 py-3">Parameter</th>
                <th scope="col" className="px-5 py-3">Unit</th>
                <th scope="col" className="px-5 py-3">Acceptable Limit (Warning)</th>
                <th scope="col" className="px-5 py-3">Permissible Limit (Critical)</th>
                <th scope="col" className="px-5 py-3">Governing Standard</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-primary)] bg-[var(--bg-surface)]">
              {loading && entries.length === 0 ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="px-5 py-3.5">
                      <div className="h-5 animate-pulse rounded bg-[var(--bg-subtle)]" />
                    </td>
                  </tr>
                ))
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-[var(--text-muted)]">
                    No threshold definitions returned.
                  </td>
                </tr>
              ) : (
                entries.map(([param, rule]) => (
                  <tr key={param} className="hover:bg-[var(--bg-canvas)]">
                    <td className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">
                      {param}
                    </td>
                    <td className="px-5 py-3.5 text-[var(--text-secondary)]">{rule.unit}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-medium text-[#B45309] dark:border-[#78350F] dark:bg-[#451A03] dark:text-[#FBBF24]">
                        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {formatThresholdBound(rule.acceptable, rule.unit)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-xs font-medium text-[#DC2626] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]">
                        <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {formatThresholdBound(rule.permissible, rule.unit)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                        {rule.standard}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
