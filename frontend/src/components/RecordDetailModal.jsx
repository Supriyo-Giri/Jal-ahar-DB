import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Pencil,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  MEASUREMENT_PARAMETERS,
  formatMetric,
  formatThresholdBound,
  getParameterStatus,
} from '../constants/waterQuality';
import { StatusBadge } from './StatusBadge';

export function RecordDetailModal({
  record,
  loading,
  error,
  thresholds,
  onClose,
  onEdit,
  onDelete,
}) {
  const [copied, setCopied] = useState(false);
  const isOpen = Boolean(record || loading || error);

  useEffect(() => {
    if (!isOpen) return;
    function handleEsc(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const quality = record?.quality;
  const alerts = quality?.alerts || [];

  async function handleCopyId() {
    const id = record?.record_id || record?._id;
    if (!id) return;
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Water record inspection drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-full flex-col border-l border-[var(--border-primary)] bg-[var(--bg-surface)] shadow-xl sm:max-w-[560px]">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <span>Records</span>
              <span>/</span>
              <span className="truncate font-mono text-[var(--text-primary)]">
                {record?.record_id || record?._id || 'Loading...'}
              </span>
            </div>
            <h3 className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
              Water Quality Record Details
            </h3>
          </div>

          <div className="flex items-center gap-1.5">
            {record && (
              <button
                type="button"
                onClick={handleCopyId}
                aria-label="Copy record ID"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy ID</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {loading && (
            <div className="space-y-4">
              <div className="h-20 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
              <div className="grid grid-cols-2 gap-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-20 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#DC2626] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]">
              {error}
            </div>
          )}

          {record && !loading && (
            <>
              <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-canvas)] p-4">
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  <div>
                    <div className="text-[var(--text-muted)]">Quality Status</div>
                    <div className="mt-1">
                      <StatusBadge
                        status={quality?.status}
                        alertCount={quality?.summary?.totalAlerts}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--text-muted)]">Potability</div>
                    <div
                      className={`mt-1.5 font-semibold ${
                        quality?.isPotable
                          ? 'text-[#059669] dark:text-[#34D399]'
                          : 'text-[#DC2626] dark:text-[#F87171]'
                      }`}
                    >
                      {quality?.isPotable ? 'Potable (Safe / Warning)' : 'Non-Potable (Critical)'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--text-muted)]">Dataset Type</div>
                    <div className="mt-1 font-medium text-[var(--text-primary)]">
                      {record.dataset_type}
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--text-muted)]">MongoDB _id</div>
                    <div className="mt-1 truncate font-mono text-[11px] text-[var(--text-secondary)]">
                      {record._id}
                    </div>
                  </div>
                  {record.createdAt && (
                    <div>
                      <div className="text-[var(--text-muted)]">Created</div>
                      <div className="mt-1 text-[var(--text-secondary)]">
                        {new Date(record.createdAt).toLocaleString()}
                      </div>
                    </div>
                  )}
                  {record.updatedAt && (
                    <div>
                      <div className="text-[var(--text-muted)]">Updated</div>
                      <div className="mt-1 text-[var(--text-secondary)]">
                        {new Date(record.updatedAt).toLocaleString()}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Measured Parameters
                </h4>
                <div className="grid grid-cols-2 gap-2.5">
                  {MEASUREMENT_PARAMETERS.map((param) => {
                    const value = record[param.key];
                    const rule = thresholds?.[param.key];
                    const status = getParameterStatus(value, rule);

                    const cardStyle =
                      status === 'critical'
                        ? 'border-[#FECACA] bg-[#FEF2F2] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40'
                        : status === 'warning'
                          ? 'border-[#FDE68A] bg-[#FFFBEB] dark:border-[#78350F] dark:bg-[#451A03]/40'
                          : 'border-[var(--border-primary)] bg-[var(--bg-surface)]';

                    const StatusIcon =
                      status === 'critical'
                        ? ShieldAlert
                        : status === 'warning'
                          ? AlertTriangle
                          : CheckCircle2;

                    const iconColor =
                      status === 'critical'
                        ? 'text-[#DC2626] dark:text-[#F87171]'
                        : status === 'warning'
                          ? 'text-[#D97706] dark:text-[#FBBF24]'
                          : 'text-[#059669] dark:text-[#34D399]';

                    return (
                      <div
                        key={param.key}
                        className={`rounded-lg border p-3 ${cardStyle}`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[var(--text-primary)]">{param.label}</span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                            <StatusIcon className={`h-3 w-3 ${iconColor}`} aria-hidden="true" />
                            {param.unit}
                          </span>
                        </div>
                        <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                          {formatMetric(value, param.decimals)}
                        </p>
                        {rule?.acceptable && (
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            Acceptable: {formatThresholdBound(rule.acceptable, '')}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  BIS / WHO Compliance Evaluation
                </h4>
                {alerts.length === 0 ? (
                  <div className="flex items-center gap-2.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3.5 text-xs font-medium text-[#059669] dark:border-[#065F46] dark:bg-[#052E16] dark:text-[#34D399]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    All evaluated parameters meet BIS IS 10500:2012 & WHO acceptable limits.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {alerts.map((alert, idx) => (
                      <div
                        key={`${alert.parameter}-${idx}`}
                        className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
                          alert.severity === 'critical'
                            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#FCA5A5]'
                            : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] dark:border-[#78350F] dark:bg-[#451A03] dark:text-[#FDE68A]'
                        }`}
                      >
                        {alert.severity === 'critical' ? (
                          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626] dark:text-[#F87171]" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-[#FBBF24]" aria-hidden="true" />
                        )}
                        <div>
                          <div className="font-semibold">
                            [{alert.severity.toUpperCase()}] {alert.parameter} · {alert.standard}
                          </div>
                          <div className="mt-0.5 leading-relaxed opacity-90">
                            {alert.message}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {record && (
          <div className="flex items-center justify-between border-t border-[var(--border-primary)] bg-[var(--bg-canvas)] px-5 py-3">
            <button
              type="button"
              onClick={() => onDelete(record)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#FECACA] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] dark:border-[#7F1D1D] dark:text-[#F87171] dark:hover:bg-[#450A0A]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => onEdit(record)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#2563EB] px-3.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1D4ED8]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Record
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
