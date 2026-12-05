import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Droplets,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sun,
  Table2,
  UploadCloud,
  WifiOff,
  X,
} from 'lucide-react';
import { waterApi } from './api/waterApi';
import { AlertsPanel } from './components/AlertsPanel';
import { CommandPalette } from './components/CommandPalette';
import { ImportSeedPanel } from './components/ImportSeedPanel';
import { OverviewPanel } from './components/OverviewPanel';
import { RecordDetailModal } from './components/RecordDetailModal';
import { RecordFormModal } from './components/RecordFormModal';
import { RecordsExplorer } from './components/RecordsExplorer';
import { HealthIndicator } from './components/StatusBadge';
import { ThresholdsPanel } from './components/ThresholdsPanel';
import { downloadRecordsCsv } from './constants/waterQuality';

const NAV_ITEMS = [
  { id: 'overview', label: 'Analytics', shortLabel: 'Analytics', icon: Activity },
  { id: 'records', label: 'Records', shortLabel: 'Records', icon: Table2 },
  { id: 'alerts', label: 'Alerts', shortLabel: 'Alerts', icon: AlertTriangle },
  { id: 'import', label: 'Seed & Bulk', shortLabel: 'Import', icon: UploadCloud },
  { id: 'thresholds', label: 'Thresholds', shortLabel: 'Rules', icon: BookOpen },
];

const DEFAULT_RECORD_FILTERS = {
  dataset_type: '',
  record_id: '',
  ranges: {},
  page: 1,
  limit: 20,
  sortBy: '_id',
  sortOrder: 'desc',
  includeQuality: true,
};

function getInitialTheme() {
  try {
    return localStorage.getItem('jal-ahar-theme') === 'black' ? 'black' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  // Sync theme class with <html> and localStorage
  useEffect(() => {
    const isBlack = theme === 'black';
    document.documentElement.classList.toggle('dark', isBlack);
    try {
      localStorage.setItem('jal-ahar-theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'black' ? 'light' : 'black'));
  }, []);

  // Health & Thresholds
  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState('');

  const [thresholds, setThresholds] = useState(null);
  const [thresholdsLoading, setThresholdsLoading] = useState(false);
  const [thresholdsError, setThresholdsError] = useState('');

  // Overview Stats
  const [statsDatasetFilter, setStatsDatasetFilter] = useState('');
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState('');

  // Records Explorer
  const [recordFilters, setRecordFilters] = useState(DEFAULT_RECORD_FILTERS);
  const [recordsData, setRecordsData] = useState(null);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState('');

  // Alerts Triage
  const [alertSeverity, setAlertSeverity] = useState('all');
  const [alertDatasetFilter, setAlertDatasetFilter] = useState('');
  const [alertSortBy, setAlertSortBy] = useState('_id');
  const [alertSortOrder, setAlertSortOrder] = useState('desc');
  const [alertPage, setAlertPage] = useState(1);
  const [alertsData, setAlertsData] = useState(null);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [alertsError, setAlertsError] = useState('');

  // Slide-Over Detail Drawer
  const [detailRecord, setDetailRecord] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  // Create / Edit Modal
  const [formState, setFormState] = useState({
    open: false,
    mode: 'create',
    initialRecord: null,
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formDetails, setFormDetails] = useState(null);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Toast Notification
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError('');
    try {
      const res = await waterApi.getHealth();
      setHealth(res);
    } catch (err) {
      setHealthError(err.message);
    } finally {
      setHealthLoading(false);
    }
  }, []);

  const fetchThresholds = useCallback(async () => {
    setThresholdsLoading(true);
    setThresholdsError('');
    try {
      const res = await waterApi.getThresholds();
      setThresholds(res.data);
    } catch (err) {
      setThresholdsError(err.message);
    } finally {
      setThresholdsLoading(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError('');
    try {
      const res = await waterApi.getStats({
        dataset_type: statsDatasetFilter.trim() || undefined,
      });
      setStats(res.data);
    } catch (err) {
      setStatsError(err.message);
    } finally {
      setStatsLoading(false);
    }
  }, [statsDatasetFilter]);

  const fetchRecords = useCallback(async () => {
    setRecordsLoading(true);
    setRecordsError('');
    try {
      const res = await waterApi.listRecords({
        dataset_type: recordFilters.dataset_type.trim() || undefined,
        record_id: recordFilters.record_id.trim() || undefined,
        ...recordFilters.ranges,
        page: recordFilters.page,
        limit: recordFilters.limit,
        sortBy: recordFilters.sortBy,
        sortOrder: recordFilters.sortOrder,
        includeQuality: recordFilters.includeQuality ? 'true' : undefined,
      });
      setRecordsData(res);
    } catch (err) {
      setRecordsError(err.message);
    } finally {
      setRecordsLoading(false);
    }
  }, [recordFilters]);

  const fetchAlerts = useCallback(async () => {
    setAlertsLoading(true);
    setAlertsError('');
    try {
      const res = await waterApi.listAlerts({
        severity: alertSeverity,
        dataset_type: alertDatasetFilter.trim() || undefined,
        sortBy: alertSortBy,
        sortOrder: alertSortOrder,
        page: alertPage,
        limit: 15,
      });
      setAlertsData(res);
    } catch (err) {
      setAlertsError(err.message);
    } finally {
      setAlertsLoading(false);
    }
  }, [alertSeverity, alertDatasetFilter, alertSortBy, alertSortOrder, alertPage]);

  const refreshAllData = useCallback(() => {
    fetchHealth();
    fetchStats();
    fetchRecords();
    fetchAlerts();
  }, [fetchHealth, fetchStats, fetchRecords, fetchAlerts]);

  useEffect(() => {
    fetchHealth();
    fetchThresholds();
  }, [fetchHealth, fetchThresholds]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const openCreateModal = useCallback(() => {
    setFormError('');
    setFormDetails(null);
    setFormState({ open: true, mode: 'create', initialRecord: null });
  }, []);

  // Global Keyboard Shortcuts: Cmd/Ctrl+K (Palette), C (Create), T (Toggle Black Theme)
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
        return;
      }
      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable;

      if (!isTyping && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const key = e.key.toLowerCase();
        if (key === 'c') {
          e.preventDefault();
          openCreateModal();
        } else if (key === 't') {
          e.preventDefault();
          toggleTheme();
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openCreateModal, toggleTheme]);

  async function handleInspectRecord(id) {
    setDetailRecord(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const res = await waterApi.getRecordById(id, { includeQuality: true });
      setDetailRecord(res.data);
    } catch (err) {
      setDetailError(err.message);
    } finally {
      setDetailLoading(false);
    }
  }

  function openEditModal(record) {
    setDetailRecord(null);
    setFormError('');
    setFormDetails(null);
    setFormState({ open: true, mode: 'edit', initialRecord: record });
  }

  async function handleFormSubmit({ mode, method, targetId, payload }) {
    setFormSubmitting(true);
    setFormError('');
    setFormDetails(null);
    try {
      if (mode === 'create') {
        await waterApi.createRecord(payload);
        showToast('Water quality record created.');
      } else if (method === 'PUT') {
        await waterApi.replaceRecord(targetId, payload);
        showToast('Record replaced via PUT.');
      } else {
        await waterApi.updateRecord(targetId, payload);
        showToast('Record updated via PATCH.');
      }
      setFormState({ open: false, mode: 'create', initialRecord: null });
      refreshAllData();
    } catch (err) {
      setFormError(err.message);
      setFormDetails(err.details);
    } finally {
      setFormSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const targetId = deleteTarget._id || deleteTarget.record_id;
      await waterApi.deleteRecord(targetId);
      showToast(`Deleted record ${deleteTarget.record_id || targetId}.`);
      setDeleteTarget(null);
      setDetailRecord(null);
      refreshAllData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  }

  function handleSelectDataset(datasetType) {
    setRecordFilters((prev) => ({
      ...prev,
      dataset_type: datasetType || '',
      page: 1,
    }));
    setActiveTab('records');
    setMobileMenuOpen(false);
  }

  const alertBadgeCount = stats?.compliance?.alertCount ?? 0;
  const datasets = stats?.datasets || [];
  const activeNavItem = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];
  const isBlack = theme === 'black';

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Left Primary Navigation Rail (248px expanded / 64px collapsed) */}
      <aside
        aria-label="Primary workspace navigation"
        className={`hidden md:flex md:flex-col md:border-r md:border-[var(--border-primary)] md:bg-[var(--bg-subtle)] md:transition-[width] md:duration-150 ${
          sidebarCollapsed ? 'md:w-16' : 'md:w-[248px]'
        } shrink-0`}
      >
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between border-b border-[var(--border-primary)] px-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#2563EB] text-[#FFFFFF]">
              <Droplets className="h-4 w-4" aria-hidden="true" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  Jal-Ahar
                </div>
                <div className="truncate text-[11px] text-[var(--text-muted)]">
                  Water Quality Ops
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Global Quick-Create */}
        <div className="p-3">
          <button
            type="button"
            onClick={openCreateModal}
            title="Create New Record (C)"
            aria-label="Create New Record"
            className={`flex h-9 w-full items-center justify-center gap-2 rounded-md bg-[#2563EB] text-xs font-semibold text-[#FFFFFF] transition hover:bg-[#1D4ED8] ${
              sidebarCollapsed ? 'px-0' : 'px-3'
            }`}
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span>New Record</span>}
          </button>
        </div>

        {/* Primary Module Links */}
        <nav className="flex-1 space-y-1 px-2.5 py-1" aria-label="Workspace sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                title={sidebarCollapsed ? item.label : undefined}
                className={`flex h-9 w-full items-center justify-between rounded-md px-2.5 text-xs font-medium transition ${
                  isActive
                    ? 'bg-[var(--brand-subtle)] text-[var(--brand-subtle-text)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[#2563EB]' : 'text-[var(--text-muted)]'
                    }`}
                    aria-hidden="true"
                  />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!sidebarCollapsed && item.id === 'alerts' && alertBadgeCount > 0 && (
                  <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#DC2626] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]">
                    {alertBadgeCount.toLocaleString()}
                  </span>
                )}
              </button>
            );
          })}

          {/* Pinned Datasets Section */}
          {!sidebarCollapsed && datasets.length > 0 && (
            <div className="pt-5">
              <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Datasets
              </div>
              <div className="space-y-0.5">
                {datasets.slice(0, 8).map((ds) => (
                  <button
                    key={ds.dataset_type || 'unspecified'}
                    type="button"
                    onClick={() => handleSelectDataset(ds.dataset_type)}
                    className="flex h-8 w-full items-center justify-between rounded-md px-2.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-[2px] bg-[#2563EB]"
                        aria-hidden="true"
                      />
                      <span className="truncate">{ds.dataset_type || 'unspecified'}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {ds.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </nav>

        {/* Bottom Controls: Theme Toggle + Rail Collapse */}
        <div className="space-y-1 border-t border-[var(--border-primary)] p-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={isBlack}
            aria-label={isBlack ? 'Switch to Light theme' : 'Switch to Black theme'}
            title={isBlack ? 'Light Theme (T)' : 'Black Theme (T)'}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-md px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {isBlack ? (
              <Sun className="h-4 w-4 shrink-0 text-[#FBBF24]" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {!sidebarCollapsed && (
              <span className="flex-1 text-left">
                {isBlack ? 'Light Theme' : 'Black Theme'}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-md px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                <span className="flex-1 text-left">Collapse Rail</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden bg-black/60"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="flex h-full w-72 flex-col border-r border-[var(--border-primary)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between border-b border-[var(--border-primary)] pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#2563EB] text-[#FFFFFF]">
                  <Droplets className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-sm font-semibold text-[var(--text-primary)]">Jal-Ahar</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex h-11 w-full items-center justify-between rounded-md px-3 text-sm font-medium ${
                      isActive
                        ? 'bg-[var(--brand-subtle)] text-[var(--brand-subtle-text)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {item.label}
                    </span>
                    {item.id === 'alerts' && alertBadgeCount > 0 && (
                      <span className="rounded-full bg-[#FEF2F2] px-2 py-0.5 text-xs font-semibold text-[#DC2626] dark:bg-[#450A0A] dark:text-[#F87171]">
                        {alertBadgeCount}
                      </span>
                    )}
                  </button>
                );
              })}

              {datasets.length > 0 && (
                <div className="pt-5">
                  <div className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Datasets
                  </div>
                  {datasets.map((ds) => (
                    <button
                      key={ds.dataset_type || 'unspecified'}
                      type="button"
                      onClick={() => handleSelectDataset(ds.dataset_type)}
                      className="flex h-11 w-full items-center justify-between rounded-md px-3 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <span className="truncate">{ds.dataset_type}</span>
                      <span className="font-mono text-xs text-[var(--text-muted)]">{ds.count}</span>
                    </button>
                  ))}
                </div>
              )}
            </nav>

            <div className="border-t border-[var(--border-primary)] pt-3">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                {isBlack ? (
                  <Sun className="h-4 w-4 text-[#FBBF24]" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{isBlack ? 'Switch to Light Theme' : 'Switch to Black Theme'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 md:pb-0">
        {/* Top Contextual Header (56px height) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--border-primary)] bg-[var(--bg-surface)] px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="hidden text-[var(--text-muted)] sm:inline">Jal-Ahar</span>
              <span className="hidden text-[var(--border-strong)] sm:inline">/</span>
              <span className="truncate font-semibold text-[var(--text-primary)]">
                {activeNavItem.label}
              </span>
            </div>
          </div>

          {/* Centered Global Command Trigger (Cmd/Ctrl + K) */}
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label="Open global command palette (Ctrl+K)"
            className="hidden h-9 w-full max-w-sm items-center justify-between rounded-md border border-[var(--border-primary)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] sm:flex"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Search records, jump to view...</span>
            </span>
            <kbd className="rounded border border-[var(--border-primary)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
              Ctrl K
            </kbd>
          </button>

          {/* Right Utility Controls: Theme Toggle + Health Pill */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Search"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] text-[var(--text-secondary)] sm:hidden"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={isBlack}
              aria-label={isBlack ? 'Switch to Light theme' : 'Switch to Black theme'}
              title={isBlack ? 'Switch to Light Theme (T)' : 'Switch to Black Theme (T)'}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              {isBlack ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#FBBF24]" aria-hidden="true" />
                  <span className="hidden lg:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden lg:inline">Black</span>
                </>
              )}
            </button>

            <HealthIndicator
              health={health}
              loading={healthLoading}
              error={healthError}
              onRefresh={fetchHealth}
            />
          </div>
        </header>

        {/* Slim 32px Reconnecting Banner if API is unreachable */}
        {healthError && (
          <div
            role="status"
            className="flex h-8 items-center justify-between border-b border-[#FDE68A] bg-[#FFFBEB] px-4 text-xs text-[#92400E] dark:border-[#78350F] dark:bg-[#451A03] dark:text-[#FBBF24] sm:px-6"
          >
            <span className="flex items-center gap-2 truncate">
              <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                Backend connection issue ({healthError}). Render instances may take a few seconds to wake.
              </span>
            </span>
            <button
              type="button"
              onClick={refreshAllData}
              className="ml-3 shrink-0 font-semibold underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Workspace Main Canvas */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          {activeTab === 'overview' && (
            <OverviewPanel
              stats={stats}
              thresholds={thresholds}
              recentAlerts={alertsData?.data || []}
              datasetFilter={statsDatasetFilter}
              onDatasetFilterChange={setStatsDatasetFilter}
              onSelectDataset={handleSelectDataset}
              onInspectRecord={handleInspectRecord}
              onOpenAlerts={() => setActiveTab('alerts')}
              onExportSampleCsv={() => {
                const rows = recordsData?.data || [];
                if (rows.length === 0) {
                  showToast('No loaded records to export. Open Records to load a page.', 'error');
                  return;
                }
                downloadRecordsCsv(rows, 'jal-ahar-water-records.csv');
                showToast(`Exported ${rows.length} records to CSV.`);
              }}
              onRefresh={() => {
                fetchStats();
                fetchAlerts();
              }}
              loading={statsLoading}
              error={statsError}
            />
          )}

          {activeTab === 'records' && (
            <RecordsExplorer
              recordsData={recordsData}
              thresholds={thresholds}
              filters={recordFilters}
              onFiltersChange={setRecordFilters}
              onResetFilters={() => setRecordFilters(DEFAULT_RECORD_FILTERS)}
              onQuickLookupById={handleInspectRecord}
              onOpenCreate={openCreateModal}
              onInspectRecord={handleInspectRecord}
              onEditRecord={openEditModal}
              onDeleteRecord={setDeleteTarget}
              onRefresh={fetchRecords}
              loading={recordsLoading}
              error={recordsError}
            />
          )}

          {activeTab === 'alerts' && (
            <AlertsPanel
              alertsData={alertsData}
              severity={alertSeverity}
              onSeverityChange={(sev) => {
                setAlertSeverity(sev);
                setAlertPage(1);
              }}
              datasetFilter={alertDatasetFilter}
              onDatasetFilterChange={(val) => {
                setAlertDatasetFilter(val);
                setAlertPage(1);
              }}
              sortBy={alertSortBy}
              onSortByChange={setAlertSortBy}
              sortOrder={alertSortOrder}
              onSortOrderChange={setAlertSortOrder}
              page={alertPage}
              onPageChange={setAlertPage}
              onInspectRecord={handleInspectRecord}
              onEditRecord={openEditModal}
              onDeleteRecord={setDeleteTarget}
              onRefresh={fetchAlerts}
              loading={alertsLoading}
              error={alertsError}
            />
          )}

          {activeTab === 'import' && (
            <ImportSeedPanel onDataMutated={refreshAllData} />
          )}

          {activeTab === 'thresholds' && (
            <ThresholdsPanel
              thresholds={thresholds}
              loading={thresholdsLoading}
              error={thresholdsError}
              onRefresh={fetchThresholds}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed 56px Bottom Tab Bar (≥ 44x44px tap targets) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-[var(--border-primary)] bg-[var(--bg-surface)] md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 px-2 text-[10px] font-medium ${
                isActive ? 'text-[#2563EB]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.shortLabel}</span>
              {item.id === 'alerts' && alertBadgeCount > 0 && (
                <span className="absolute right-1.5 top-1 h-2 w-2 rounded-full bg-[#DC2626]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Global Command Palette (Ctrl/Cmd + K) */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        theme={theme}
        onToggleTheme={toggleTheme}
        datasets={datasets}
        onNavigate={setActiveTab}
        onOpenCreate={openCreateModal}
        onSelectDataset={handleSelectDataset}
        onInspectRecord={handleInspectRecord}
        onRefreshAll={refreshAllData}
      />

      {/* Slide-Over Detail Drawer (560px desktop / full-screen mobile) */}
      <RecordDetailModal
        record={detailRecord}
        loading={detailLoading}
        error={detailError}
        thresholds={thresholds}
        onClose={() => {
          setDetailRecord(null);
          setDetailError('');
        }}
        onEdit={openEditModal}
        onDelete={setDeleteTarget}
      />

      {/* Create / Edit Modal */}
      <RecordFormModal
        open={formState.open}
        mode={formState.mode}
        initialRecord={formState.initialRecord}
        onClose={() => setFormState({ open: false, mode: 'create', initialRecord: null })}
        onSubmit={handleFormSubmit}
        submitting={formSubmitting}
        serverError={formError}
        serverDetails={formDetails}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete water record"
        >
          <div className="w-full max-w-md rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-6 shadow-xl">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Delete Water Quality Record?
            </h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              This will permanently remove{' '}
              <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]">
                {deleteTarget.record_id || deleteTarget._id}
              </code>{' '}
              from MongoDB.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="h-9 rounded-md bg-[#DC2626] px-3.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#B91C1C] disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Record'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-Blocking Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 right-4 z-50 flex items-center gap-3 rounded-md border border-[var(--border-strong)] bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-[#FFFFFF] shadow-lg dark:bg-[#18181B] md:bottom-5 md:right-5"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              toast.type === 'error' ? 'bg-[#EF4444]' : 'bg-[#10B981]'
            }`}
            aria-hidden="true"
          />
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-[#94A3B8] hover:text-[#FFFFFF]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
