import { useState } from 'react';
import { CheckCircle2, FileJson, Sprout, Upload } from 'lucide-react';
import { waterApi } from '../api/waterApi';
import { SAMPLE_RECORD_TEMPLATE } from '../constants/waterQuality';

const SAMPLE_BULK_BATCH = [
  {
    ...SAMPLE_RECORD_TEMPLATE,
    record_id: undefined,
    dataset_type: 'field_sensor',
  },
  {
    pH: 7.2,
    Turbidity: 0.45,
    TDS: 320.5,
    Temperature: 22.8,
    EC: 640.0,
    Iron: 0.12,
    Copper: 0.02,
    Hardness: 145.0,
    Chloride: 98.0,
    Arsenic: 0.003,
    dataset_type: 'field_sensor',
  },
];

export function ImportSeedPanel({ onDataMutated }) {
  const [seedCount, setSeedCount] = useState(10);
  const [seedDatasetType, setSeedDatasetType] = useState('prototype_dummy');
  const [includePrototype, setIncludePrototype] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState(null);
  const [seedError, setSeedError] = useState('');

  const [bulkJson, setBulkJson] = useState(() =>
    JSON.stringify(SAMPLE_BULK_BATCH, null, 2)
  );
  const [ordered, setOrdered] = useState(false);
  const [bulking, setBulking] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const [bulkError, setBulkError] = useState('');

  async function handleSeedSubmit(e) {
    e.preventDefault();
    setSeeding(true);
    setSeedError('');
    setSeedResult(null);
    try {
      const res = await waterApi.seedRecords({
        count: Number(seedCount) || 10,
        dataset_type: seedDatasetType.trim() || 'prototype_dummy',
        includePrototype,
      });
      setSeedResult(res);
      onDataMutated?.();
    } catch (err) {
      setSeedError(err.message);
    } finally {
      setSeeding(false);
    }
  }

  async function handleBulkSubmit(e) {
    e.preventDefault();
    setBulkError('');
    setBulkResult(null);

    let parsed;
    try {
      parsed = JSON.parse(bulkJson);
    } catch {
      setBulkError('Invalid JSON syntax. Provide an array [...] or { "records": [...] }.');
      return;
    }

    const list = Array.isArray(parsed) ? parsed : parsed?.records;
    if (!Array.isArray(list) || list.length === 0) {
      setBulkError('Payload must be a non-empty array or { "records": [...] }.');
      return;
    }
    if (list.length > 1000) {
      setBulkError('Bulk insert supports at most 1000 records per request.');
      return;
    }

    setBulking(true);
    try {
      const res = await waterApi.bulkInsertRecords(parsed, { ordered });
      setBulkResult(res);
      onDataMutated?.();
    } catch (err) {
      setBulkError(err.message);
    } finally {
      setBulking(false);
    }
  }

  function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBulkJson(reader.result);
        setBulkError('');
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Seed & Bulk Import
        </h2>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          Generate prototype sample datasets or ingest up to 1,000 JSON water quality records in one batch.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Seed Card */}
        <form
          onSubmit={handleSeedSubmit}
          className="flex flex-col justify-between space-y-5 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-5"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#ECFDF5] text-[#059669] dark:bg-[#052E16] dark:text-[#34D399]">
                <Sprout className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Seed Sample Records
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Skips any conflicting <code className="font-mono">record_id</code> values automatically.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="seedCountInput" className="block text-xs font-medium text-[var(--text-primary)]">
                  Record Count
                </label>
                <input
                  id="seedCountInput"
                  type="number"
                  min={1}
                  max={500}
                  value={seedCount}
                  onChange={(e) => setSeedCount(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label htmlFor="seedDatasetInput" className="block text-xs font-medium text-[var(--text-primary)]">
                  dataset_type
                </label>
                <input
                  id="seedDatasetInput"
                  type="text"
                  value={seedDatasetType}
                  onChange={(e) => setSeedDatasetType(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={includePrototype}
                onChange={(e) => setIncludePrototype(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-strong)] text-[#2563EB]"
              />
              <span>
                Include canonical prototype record (<code className="font-mono">includePrototype</code>)
              </span>
            </label>

            {seedError && (
              <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#DC2626] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]">
                {seedError}
              </div>
            )}

            {seedResult && (
              <div className="rounded-md border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs text-[#059669] dark:border-[#065F46] dark:bg-[#052E16] dark:text-[#34D399]">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Seed completed
                </div>
                <p className="mt-1">
                  Inserted: <strong>{seedResult.insertedCount}</strong> · Skipped duplicates:{' '}
                  <strong>{seedResult.skippedCount}</strong>
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={seeding}
            className="h-9 w-full rounded-md bg-[#059669] px-4 text-xs font-semibold text-[#FFFFFF] hover:bg-[#047857] disabled:opacity-50"
          >
            {seeding ? 'Seeding Database...' : 'Run POST /api/records/seed'}
          </button>
        </form>

        {/* Bulk Insert Card */}
        <form
          onSubmit={handleBulkSubmit}
          className="flex flex-col justify-between space-y-4 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] p-5"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--brand-subtle)] text-[#2563EB]">
                  <FileJson className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Bulk JSON Insert
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Paste JSON array or load a <code className="font-mono">.json</code> file (max 1,000).
                  </p>
                </div>
              </div>

              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-primary)] bg-[var(--bg-canvas)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]">
                <Upload className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
                Load File
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <textarea
              rows={11}
              aria-label="Bulk JSON records payload"
              value={bulkJson}
              onChange={(e) => setBulkJson(e.target.value)}
              spellCheck={false}
              className="w-full rounded-md border border-[var(--border-primary)] bg-[#09090B] p-3 font-mono text-xs text-[#F8FAFC]"
            />

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={ordered}
                onChange={(e) => setOrdered(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-strong)] text-[#2563EB]"
              />
              <span>
                Ordered insert (<code className="font-mono">ordered=true</code> — halt on first error)
              </span>
            </label>

            {bulkError && (
              <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#DC2626] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]">
                {bulkError}
              </div>
            )}

            {bulkResult && (
              <div className="rounded-md border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs text-[#059669] dark:border-[#065F46] dark:bg-[#052E16] dark:text-[#34D399]">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Bulk insert succeeded
                </div>
                <p className="mt-1">
                  Inserted <strong>{bulkResult.insertedCount}</strong> records into MongoDB.
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={bulking}
            className="h-9 w-full rounded-md bg-[#2563EB] px-4 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {bulking ? 'Uploading Batch...' : 'Run POST /api/records/bulk'}
          </button>
        </form>
      </div>
    </div>
  );
}
