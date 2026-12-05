import { useState } from 'react';
import {
  Download,
  Eye,
  Filter,
  Kanban,
  List,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  MEASUREMENT_PARAMETERS,
  downloadRecordsCsv,
  formatMetric,
  getParameterStatus,
} from '../constants/waterQuality';
import { StatusBadge } from './StatusBadge';

const BOARD_COLUMNS = [
  { id: 'safe', title: 'Safe & Potable', dot: 'bg-[#059669] dark:bg-[#34D399]' },
  { id: 'warning', title: 'Warning (Desirable Exceeded)', dot: 'bg-[#D97706] dark:bg-[#FBBF24]' },
  { id: 'critical', title: 'Critical (Non-Potable)', dot: 'bg-[#DC2626] dark:bg-[#F87171]' },
];

export function RecordsExplorer({
  recordsData,
  thresholds,
  filters,
  onFiltersChange,
  onResetFilters,
  onQuickLookupById,
  onOpenCreate,
  onInspectRecord,
  onEditRecord,
  onDeleteRecord,
  onRefresh,
  loading,
  error,
}) {
  const [viewMode, setViewMode] = useState('list');
  const [showRangeFilters, setShowRangeFilters] = useState(false);
  const [lookupId, setLookupId] = useState('');

  const records = recordsData?.data || [];
  const pagination = recordsData?.pagination || {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  };

  function updateField(key, value) {
    onFiltersChange({
      ...filters,
      [key]: value,
      page: key === 'page' ? value : 1,
    });
  }

  function handleSwitchView(nextView) {
    setViewMode(nextView);
    if (nextView === 'board' && !filters.includeQuality) {
      onFiltersChange({ ...filters, includeQuality: true });
    }
  }

  function handleRangeChange(paramKey, bound, value) {
    const filterKey = `${paramKey}_${bound}`;
    const nextRanges = { ...filters.ranges };
    if (value === '') {
      delete nextRanges[filterKey];
    } else {
      nextRanges[filterKey] = value;
    }
    onFiltersChange({
      ...filters,
      ranges: nextRanges,
      page: 1,
    });
  }

  function handleLookupSubmit(e) {
    e.preventDefault();
    const trimmed = lookupId.trim();
    if (!trimmed) return;
    onQuickLookupById(trimmed);
  }

  const activeRangeCount = Object.keys(filters.ranges || {}).length;

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Water Quality Records
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Inspect, filter, and manage records in List or Status Board views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-md border border-[var(--border-primary)] bg-[var(--bg-subtle)] p-0.5"
            role="group"
            aria-label="Records view mode"
          >
            <button
              type="button"
              onClick={() => handleSwitchView('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition ${
                viewMode === 'list'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              List
            </button>
            <button
              type="button"
              onClick={() => handleSwitchView('board')}
              aria-pressed={viewMode === 'board'}
              className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition ${
                viewMode === 'board'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" aria-hidden="true" />
              Board
            </button>
          </div>

          <button
            type="button"
            disabled={records.length === 0}
            onClick={() => downloadRecordsCsv(records)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
            Export Page
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh records"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[var(--text-secondary)] ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>

          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#2563EB] px-3.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Record
          </button>
        </div>
      </div>

      {/* View Control & Filter Toolbar */}
      <div className="space-y-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Filter className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              <input
                type="text"
                value={filters.dataset_type}
                onChange={(e) => updateField('dataset_type', e.target.value)}
                aria-label="Filter by dataset_type"
                placeholder="dataset_type (comma-separated)"
                className="h-9 w-56 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] pl-8 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            <input
              type="text"
              value={filters.record_id}
              onChange={(e) => updateField('record_id', e.target.value)}
              aria-label="Filter by exact record_id"
              placeholder="Filter exact record_id..."
              className="h-9 w-48 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 font-mono text-xs text-[var(--text-primary)] placeholder:font-sans placeholder:text-sm placeholder:text-[var(--text-muted)]"
            />

            <button
              type="button"
              onClick={() => setShowRangeFilters((v) => !v)}
              aria-expanded={showRangeFilters}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition ${
                showRangeFilters || activeRangeCount > 0
                  ? 'border-[var(--brand-subtle-border)] bg-[var(--brand-subtle)] text-[var(--brand-subtle-text)]'
                  : 'border-[var(--border-primary)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Range Filters
              {activeRangeCount > 0 && (
                <span className="rounded-full bg-[#2563EB] px-1.5 py-0.5 text-[10px] font-semibold text-[#FFFFFF]">
                  {activeRangeCount}
                </span>
              )}
            </button>

            {(filters.dataset_type || filters.record_id || activeRangeCount > 0) && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex h-9 items-center gap-1 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>

          {/* Direct GET /api/records/:id Lookup */}
          <form onSubmit={handleLookupSubmit} className="flex items-center gap-1.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              <input
                type="text"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                aria-label="Inspect record by _id or record_id"
                placeholder="Inspect _id or record_id"
                className="h-9 w-48 rounded-md border border-[var(--border-primary)] bg-[var(--bg-canvas)] pl-8 pr-2.5 font-mono text-xs text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)]"
              />
            </div>
            <button
              type="submit"
              className="h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Inspect
            </button>
          </form>
        </div>

        {/* Sort, Pagination Limit & Quality Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-primary)] pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="sortBySelect" className="font-medium text-[var(--text-muted)]">
              Sort:
            </label>
            <select
              id="sortBySelect"
              value={filters.sortBy}
              onChange={(e) => updateField('sortBy', e.target.value)}
              className="h-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="_id">Latest (_id)</option>
              <option value="createdAt">createdAt</option>
              <option value="dataset_type">dataset_type</option>
              <option value="record_id">record_id</option>
              {MEASUREMENT_PARAMETERS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort order"
              value={filters.sortOrder}
              onChange={(e) => updateField('sortOrder', e.target.value)}
              className="h-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>

            <label htmlFor="limitSelect" className="ml-2 font-medium text-[var(--text-muted)]">
              Rows:
            </label>
            <select
              id="limitSelect"
              value={filters.limit}
              onChange={(e) => updateField('limit', Number(e.target.value))}
              className="h-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={filters.includeQuality}
              disabled={viewMode === 'board'}
              onChange={(e) => updateField('includeQuality', e.target.checked)}
              className="h-4 w-4 rounded border-[var(--border-strong)] text-[#2563EB]"
            />
            <span>Evaluate BIS/WHO quality</span>
          </label>
        </div>

        {/* Expandable Numeric Range Filters */}
        {showRangeFilters && (
          <div className="border-t border-[var(--border-primary)] pt-3">
            <div className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
              Parameter Range Filters (<code className="font-mono">&lt;Param&gt;_min</code> /{' '}
              <code className="font-mono">&lt;Param&gt;_max</code>)
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {MEASUREMENT_PARAMETERS.map((param) => (
                <div
                  key={param.key}
                  className="rounded-md border border-[var(--border-primary)] bg-[var(--bg-canvas)] p-2.5"
                >
                  <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--text-primary)]">
                    <span>{param.label}</span>
                    <span className="text-[11px] text-[var(--text-muted)]">{param.unit}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      step="any"
                      placeholder="Min"
                      aria-label={`${param.label} minimum`}
                      value={filters.ranges?.[`${param.key}_min`] ?? ''}
                      onChange={(e) => handleRangeChange(param.key, 'min', e.target.value)}
                      className="h-7 w-full rounded border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
                    />
                    <input
                      type="number"
                      step="any"
                      placeholder="Max"
                      aria-label={`${param.label} maximum`}
                      value={filters.ranges?.[`${param.key}_max`] ?? ''}
                      onChange={(e) => handleRangeChange(param.key, 'max', e.target.value)}
                      className="h-7 w-full rounded border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#DC2626] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]">
          <span>Failed to load records: {error}</span>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-md border border-current px-3 py-1 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* BOARD VIEW (Status Columns) */}
      {viewMode === 'board' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {BOARD_COLUMNS.map((col) => {
            const colRecords = records.filter(
              (rec) => (rec.quality?.status || 'safe') === col.id
            );
            return (
              <section
                key={col.id}
                aria-label={col.title}
                className="flex flex-col rounded-lg border border-[var(--border-primary)] bg-[var(--bg-subtle)] p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} aria-hidden="true" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                      {col.title}
                    </h3>
                  </div>
                  <span className="rounded-full border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                    {colRecords.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colRecords.length === 0 ? (
                    <div className="rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-6 text-center text-xs text-[var(--text-muted)]">
                      No {col.id} records on this page
                    </div>
                  ) : (
                    colRecords.map((rec) => {
                      const alerts = rec.quality?.alerts || [];
                      const visibleAlerts = alerts.slice(0, 2);
                      const overflowAlerts = alerts.length - visibleAlerts.length;

                      return (
                        <article
                          key={rec._id || rec.record_id}
                          className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-3.5 transition hover:border-[var(--border-strong)]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onInspectRecord(rec.record_id || rec._id)}
                              className="truncate font-mono text-xs font-semibold text-[#2563EB] hover:underline dark:text-[#60A5FA]"
                            >
                              {rec.record_id || rec._id}
                            </button>
                            <StatusBadge
                              status={rec.quality?.status}
                              alertCount={rec.quality?.summary?.totalAlerts}
                            />
                          </div>

                          <div className="mt-2 text-xs text-[var(--text-secondary)]">
                            <span className="font-medium text-[var(--text-primary)]">{rec.dataset_type}</span>
                            {' · '}pH {formatMetric(rec.pH)} · TDS {formatMetric(rec.TDS)} · As{' '}
                            {formatMetric(rec.Arsenic, 4)}
                          </div>

                          {visibleAlerts.length > 0 && (
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              {visibleAlerts.map((a, idx) => (
                                <span
                                  key={idx}
                                  className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                                    a.severity === 'critical'
                                      ? 'bg-[#FEF2F2] text-[#DC2626] dark:bg-[#450A0A] dark:text-[#F87171]'
                                      : 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#451A03] dark:text-[#FBBF24]'
                                  }`}
                                >
                                  {a.parameter}: {a.value}
                                </span>
                              ))}
                              {overflowAlerts > 0 && (
                                <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                                  +{overflowAlerts}
                                </span>
                              )}
                            </div>
                          )}

                          <div className="mt-3 flex items-center justify-between border-t border-[var(--border-primary)] pt-2.5 text-[11px] text-[var(--text-muted)]">
                            <span>
                              {rec.quality?.isPotable ? 'Potable' : 'Non-potable'}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onInspectRecord(rec.record_id || rec._id)}
                                aria-label={`Inspect ${rec.record_id}`}
                                className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditRecord(rec)}
                                aria-label={`Edit ${rec.record_id}`}
                                className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[#2563EB]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteRecord(rec)}
                                aria-label={`Delete ${rec.record_id}`}
                                className="rounded p-1 text-[var(--text-secondary)] hover:bg-[#FEF2F2] hover:text-[#DC2626] dark:hover:bg-[#450A0A]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* LIST (TABLE) VIEW */
        <div className="overflow-hidden rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-primary)] text-left text-xs">
              <thead className="bg-[var(--bg-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Record / Dataset
                  </th>
                  {filters.includeQuality && (
                    <th scope="col" className="px-3 py-3">
                      Status
                    </th>
                  )}
                  {MEASUREMENT_PARAMETERS.map((p) => (
                    <th
                      key={p.key}
                      scope="col"
                      aria-sort={
                        filters.sortBy === p.key
                          ? filters.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                      }
                      className="px-3 py-3 text-right whitespace-nowrap"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onFiltersChange({
                            ...filters,
                            sortBy: p.key,
                            sortOrder:
                              filters.sortBy === p.key && filters.sortOrder === 'desc'
                                ? 'asc'
                                : 'desc',
                            page: 1,
                          })
                        }
                        className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                      >
                        <span>{p.label}</span>
                        <span className="font-normal lowercase text-[var(--text-muted)]">
                          ({p.unit})
                        </span>
                      </button>
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-primary)] bg-[var(--bg-surface)]">
                {loading && records.length === 0 ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td
                        colSpan={filters.includeQuality ? 13 : 12}
                        className="px-4 py-3"
                      >
                        <div className="h-5 animate-pulse rounded bg-[var(--bg-subtle)]" />
                      </td>
                    </tr>
                  ))
                ) : records.length === 0 ? (
                  <tr>
                    <td
                      colSpan={filters.includeQuality ? 13 : 12}
                      className="px-4 py-12 text-center"
                    >
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        No records match the current filters
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        Adjust your dataset or numeric range filters, or add a new sample.
                      </p>
                      {(filters.dataset_type || filters.record_id || activeRangeCount > 0) && (
                        <button
                          type="button"
                          onClick={onResetFilters}
                          className="mt-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                        >
                          Clear Filters
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  records.map((rec) => (
                    <tr
                      key={rec._id || rec.record_id}
                      className="transition hover:bg-[var(--bg-canvas)]"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onInspectRecord(rec.record_id || rec._id)}
                          className="font-mono text-xs font-semibold text-[#2563EB] hover:underline dark:text-[#60A5FA]"
                        >
                          {rec.record_id || rec._id}
                        </button>
                        <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          {rec.dataset_type}
                        </div>
                      </td>

                      {filters.includeQuality && (
                        <td className="px-3 py-3 whitespace-nowrap">
                          <StatusBadge
                            status={rec.quality?.status}
                            alertCount={rec.quality?.summary?.totalAlerts}
                          />
                        </td>
                      )}

                      {MEASUREMENT_PARAMETERS.map((param) => {
                        const val = rec[param.key];
                        const status = getParameterStatus(val, thresholds?.[param.key]);
                        const cellClass =
                          status === 'critical'
                            ? 'font-semibold text-[#DC2626] bg-[#FEF2F2] dark:text-[#F87171] dark:bg-[#450A0A]/40'
                            : status === 'warning'
                              ? 'font-semibold text-[#B45309] bg-[#FFFBEB] dark:text-[#FBBF24] dark:bg-[#451A03]/40'
                              : 'text-[var(--text-primary)]';

                        return (
                          <td
                            key={param.key}
                            className={`px-3 py-3 text-right tabular-nums whitespace-nowrap ${cellClass}`}
                          >
                            {formatMetric(val, param.decimals)}
                          </td>
                        );
                      })}

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onInspectRecord(rec.record_id || rec._id)}
                            aria-label={`Inspect record ${rec.record_id || rec._id}`}
                            className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditRecord(rec)}
                            aria-label={`Edit record ${rec.record_id || rec._id}`}
                            className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[#2563EB]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRecord(rec)}
                            aria-label={`Delete record ${rec.record_id || rec._id}`}
                            className="flex h-8 w-8 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[#FEF2F2] hover:text-[#DC2626] dark:hover:bg-[#450A0A]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Bar */}
      <div className="flex flex-col gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
        <span>
          Page <strong className="text-[var(--text-primary)]">{pagination.page}</strong> of{' '}
          <strong className="text-[var(--text-primary)]">{pagination.totalPages}</strong> ·{' '}
          <strong className="text-[var(--text-primary)]">{pagination.total.toLocaleString()}</strong>{' '}
          matching records
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={filters.page <= 1 || loading}
            onClick={() => updateField('page', filters.page - 1)}
            className="h-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={filters.page >= pagination.totalPages || loading}
            onClick={() => updateField('page', filters.page + 1)}
            className="h-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
