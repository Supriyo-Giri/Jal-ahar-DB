import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CornerDownLeft,
  Database,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Sun,
  Table2,
  UploadCloud,
  X,
} from 'lucide-react';

export function CommandPalette({
  open,
  onClose,
  theme,
  onToggleTheme,
  datasets = [],
  onNavigate,
  onOpenCreate,
  onSelectDataset,
  onInspectRecord,
  onRefreshAll,
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const actions = useMemo(() => {
    const trimmed = query.trim();
    const base = [
      {
        id: 'nav-overview',
        group: 'Navigation',
        label: 'Go to Analytics & Overview',
        shortcut: 'G O',
        icon: Activity,
        run: () => onNavigate('overview'),
      },
      {
        id: 'nav-records',
        group: 'Navigation',
        label: 'Go to Water Records (List & Board)',
        shortcut: 'G R',
        icon: Table2,
        run: () => onNavigate('records'),
      },
      {
        id: 'nav-alerts',
        group: 'Navigation',
        label: 'Go to Threshold Alerts Triage',
        shortcut: 'G A',
        icon: AlertTriangle,
        run: () => onNavigate('alerts'),
      },
      {
        id: 'nav-import',
        group: 'Navigation',
        label: 'Go to Seed & Bulk Import',
        shortcut: 'G I',
        icon: UploadCloud,
        run: () => onNavigate('import'),
      },
      {
        id: 'nav-thresholds',
        group: 'Navigation',
        label: 'Go to BIS / WHO Thresholds Reference',
        shortcut: 'G T',
        icon: BookOpen,
        run: () => onNavigate('thresholds'),
      },
      {
        id: 'act-create',
        group: 'Quick Actions',
        label: 'Create New Water Quality Record',
        shortcut: 'C',
        icon: Plus,
        run: () => onOpenCreate(),
      },
      {
        id: 'act-theme',
        group: 'Quick Actions',
        label: theme === 'black' ? 'Switch to Light Theme' : 'Switch to Black Theme',
        shortcut: 'T',
        icon: theme === 'black' ? Sun : Moon,
        run: () => onToggleTheme(),
      },
      {
        id: 'act-refresh',
        group: 'Quick Actions',
        label: 'Refresh Live Telemetry & Health',
        shortcut: 'R',
        icon: RefreshCw,
        run: () => onRefreshAll(),
      },
      ...datasets.map((ds) => ({
        id: `ds-${ds.dataset_type}`,
        group: 'Filter Dataset',
        label: `View dataset: ${ds.dataset_type} (${ds.count})`,
        icon: Database,
        run: () => onSelectDataset(ds.dataset_type),
      })),
    ];

    const filtered = trimmed
      ? base.filter((item) =>
          item.label.toLowerCase().includes(trimmed.toLowerCase())
        )
      : base;

    if (trimmed && !trimmed.includes(' ')) {
      filtered.unshift({
        id: 'lookup-id',
        group: 'Direct API Lookup',
        label: `Inspect record "${trimmed}" via GET /api/records/:id`,
        icon: Search,
        run: () => onInspectRecord(trimmed),
      });
    }

    return filtered;
  }, [
    query,
    theme,
    datasets,
    onNavigate,
    onOpenCreate,
    onToggleTheme,
    onSelectDataset,
    onInspectRecord,
    onRefreshAll,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [actions.length]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (actions.length ? (prev + 1) % actions.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          actions.length ? (prev - 1 + actions.length) % actions.length : 0
        );
      } else if (e.key === 'Enter' && actions[activeIndex]) {
        e.preventDefault();
        actions[activeIndex].run();
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, actions, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-20 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Global command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-center gap-3 border-b border-[var(--border-primary)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to view, toggle black theme, or enter record_id..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2" role="listbox">
          {actions.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-[var(--text-muted)]">
              No matching commands or records.
            </div>
          ) : (
            actions.map((item, idx) => {
              const Icon = item.icon;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition ${
                    isActive
                      ? 'bg-[var(--brand-subtle)] text-[var(--brand-subtle-text)]'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-[#2563EB]' : 'text-[var(--text-muted)]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="truncate font-medium">{item.label}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">{item.group}</div>
                    </div>
                  </div>
                  {item.shortcut ? (
                    <kbd className="rounded border border-[var(--border-primary)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                      {item.shortcut}
                    </kbd>
                  ) : (
                    isActive && (
                      <CornerDownLeft className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                    )
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-primary)] bg-[var(--bg-canvas)] px-4 py-2 text-[11px] text-[var(--text-muted)]">
          <span>Use ↑ ↓ arrows to navigate · Enter to run</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
