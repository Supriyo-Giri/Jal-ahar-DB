import { RefreshCw } from 'lucide-react';

export function HealthIndicator({ health, loading, error, onRefresh }) {
  const isHealthy = health?.status === 'ok' && health?.database === 'connected';
  const isDegraded = health?.status === 'ok' && health?.database !== 'connected';

  let dotClass = 'bg-[var(--text-muted)]';
  let text = 'Checking API...';
  let containerClass =
    'border-[var(--border-primary)] bg-[var(--bg-surface)] text-[var(--text-secondary)]';

  if (loading && !health) {
    dotClass = 'bg-[#0284C7] animate-pulse';
    text = 'Connecting...';
    containerClass =
      'border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1] dark:border-[#075985] dark:bg-[#082F49] dark:text-[#38BDF8]';
  } else if (error) {
    dotClass = 'bg-[#DC2626] dark:bg-[#F87171]';
    text = 'API Offline';
    containerClass =
      'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]';
  } else if (isHealthy) {
    dotClass = 'bg-[#059669] dark:bg-[#34D399]';
    text = `Connected · ${health.dbName || 'DB'} / ${health.collection || 'c1'}`;
    containerClass =
      'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669] dark:border-[#065F46] dark:bg-[#052E16] dark:text-[#34D399]';
  } else if (isDegraded) {
    dotClass = 'bg-[#64748B]';
    text = `DB: ${health.database || 'disconnected'}`;
  }

  return (
    <button
      type="button"
      onClick={onRefresh}
      aria-label={`System health: ${text}. Click to refresh`}
      title={
        health
          ? `Status: ${health.status} | DB: ${health.dbName || 'N/A'} | Collection: ${health.collection} | Checked: ${health.timestamp}`
          : error || 'Click to check /health'
      }
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition hover:brightness-95 ${containerClass}`}
    >
      <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
      <span className="max-w-[180px] truncate">{text}</span>
      <RefreshCw
        className={`h-3 w-3 shrink-0 opacity-70 ${loading ? 'animate-spin' : ''}`}
        aria-hidden="true"
      />
    </button>
  );
}
