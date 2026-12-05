import { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import {
  MEASUREMENT_PARAMETERS,
  SAMPLE_RECORD_TEMPLATE,
} from '../constants/waterQuality';

function buildInitialForm(initialRecord) {
  const form = {
    record_id: initialRecord?.record_id ?? '',
    dataset_type: initialRecord?.dataset_type ?? 'prototype_dummy',
  };
  for (const param of MEASUREMENT_PARAMETERS) {
    const val = initialRecord?.[param.key];
    form[param.key] = val !== undefined && val !== null ? String(val) : '';
  }
  return form;
}

export function RecordFormModal({
  open,
  mode,
  initialRecord,
  onClose,
  onSubmit,
  submitting,
  serverError,
  serverDetails,
}) {
  const [form, setForm] = useState(() => buildInitialForm(initialRecord));
  const [updateMethod, setUpdateMethod] = useState('PATCH');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(buildInitialForm(initialRecord));
      setUpdateMethod('PATCH');
      setLocalError('');
    }
  }, [open, initialRecord]);

  useEffect(() => {
    if (!open) return;
    function handleEsc(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const isEdit = mode === 'edit';

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (localError) setLocalError('');
  }

  function fillSampleValues() {
    setForm((prev) => {
      const next = { ...prev };
      for (const param of MEASUREMENT_PARAMETERS) {
        next[param.key] = String(SAMPLE_RECORD_TEMPLATE[param.key]);
      }
      if (!next.dataset_type) {
        next.dataset_type = SAMPLE_RECORD_TEMPLATE.dataset_type;
      }
      return next;
    });
    setLocalError('');
  }

  function handleSubmit(e) {
    e.preventDefault();
    setLocalError('');

    const payload = {};

    if (!isEdit || updateMethod === 'PUT') {
      for (const param of MEASUREMENT_PARAMETERS) {
        const raw = form[param.key].trim();
        if (raw === '') {
          setLocalError(`${param.label} is required for ${isEdit ? 'PUT' : 'POST'}.`);
          return;
        }
        const num = Number(raw);
        if (!Number.isFinite(num)) {
          setLocalError(`${param.label} must be a valid number.`);
          return;
        }
        payload[param.key] = num;
      }
      if (form.dataset_type.trim()) {
        payload.dataset_type = form.dataset_type.trim();
      }
      if (form.record_id.trim()) {
        payload.record_id = form.record_id.trim();
      }
    } else {
      for (const param of MEASUREMENT_PARAMETERS) {
        const raw = form[param.key].trim();
        const prevVal =
          initialRecord?.[param.key] !== undefined && initialRecord?.[param.key] !== null
            ? String(initialRecord[param.key])
            : '';
        if (raw !== prevVal) {
          if (raw === '') {
            setLocalError(`${param.label} cannot be blank when modified.`);
            return;
          }
          const num = Number(raw);
          if (!Number.isFinite(num)) {
            setLocalError(`${param.label} must be a valid number.`);
            return;
          }
          payload[param.key] = num;
        }
      }
      if (form.dataset_type.trim() !== (initialRecord?.dataset_type ?? '')) {
        if (!form.dataset_type.trim()) {
          setLocalError('dataset_type cannot be blank.');
          return;
        }
        payload.dataset_type = form.dataset_type.trim();
      }
      if (form.record_id.trim() !== (initialRecord?.record_id ?? '')) {
        if (!form.record_id.trim()) {
          setLocalError('record_id cannot be blank when modified.');
          return;
        }
        payload.record_id = form.record_id.trim();
      }
      if (Object.keys(payload).length === 0) {
        setLocalError('No fields were modified for PATCH update.');
        return;
      }
    }

    onSubmit({
      mode,
      method: isEdit ? updateMethod : 'POST',
      targetId: initialRecord?._id || initialRecord?.record_id,
      payload,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? 'Edit water record' : 'Create water record'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[var(--border-primary)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              {isEdit ? 'Edit Water Quality Record' : 'Create Water Quality Record'}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {isEdit
                ? `Target: ${initialRecord?.record_id || initialRecord?._id}`
                : 'Submit all 10 measurements to POST /api/records'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form modal"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-canvas)] p-3">
            {isEdit ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Update mode:</span>
                <div className="inline-flex rounded-md border border-[var(--border-primary)] bg-[var(--bg-subtle)] p-0.5">
                  {['PATCH', 'PUT'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setUpdateMethod(m)}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                        updateMethod === m
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {m} {m === 'PATCH' ? '(Partial)' : '(Full Replace)'}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <span className="text-xs text-[var(--text-secondary)]">
                Leave <code className="font-mono">record_id</code> empty to auto-generate.
              </span>
            )}

            {!isEdit && (
              <button
                type="button"
                onClick={fillSampleValues}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--brand-subtle-border)] bg-[var(--brand-subtle)] px-3 text-xs font-medium text-[var(--brand-subtle-text)] hover:brightness-95"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Fill Sample Values
              </button>
            )}
          </div>

          {(localError || serverError) && (
            <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#DC2626] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]">
              <div className="font-semibold">{localError || serverError}</div>
              {Array.isArray(serverDetails) && serverDetails.length > 0 && (
                <ul className="mt-1.5 list-disc pl-4 space-y-0.5">
                  {serverDetails.map((d, idx) => (
                    <li key={idx}>
                      {typeof d === 'string'
                        ? d
                        : `${d.field ? `${d.field}: ` : ''}${d.message || JSON.stringify(d)}`}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="formDatasetType" className="block text-xs font-medium text-[var(--text-primary)]">
                dataset_type
              </label>
              <input
                id="formDatasetType"
                type="text"
                value={form.dataset_type}
                onChange={(e) => handleChange('dataset_type', e.target.value)}
                placeholder="prototype_dummy"
                className="mt-1 h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="formRecordId" className="block text-xs font-medium text-[var(--text-primary)]">
                record_id <span className="font-normal text-[var(--text-muted)]">(optional)</span>
              </label>
              <input
                id="formRecordId"
                type="text"
                value={form.record_id}
                onChange={(e) => handleChange('record_id', e.target.value)}
                placeholder="auto-generated if empty"
                className="mt-1 h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-3 font-mono text-xs text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Sensor / Lab Measurements
            </h4>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {MEASUREMENT_PARAMETERS.map((param) => (
                <div key={param.key}>
                  <label
                    htmlFor={`field-${param.key}`}
                    className="flex items-center justify-between text-xs font-medium text-[var(--text-primary)]"
                  >
                    <span>{param.label}</span>
                    <span className="text-[11px] font-normal text-[var(--text-muted)]">{param.unit}</span>
                  </label>
                  <input
                    id={`field-${param.key}`}
                    type="number"
                    step="any"
                    min={param.min}
                    max={param.max}
                    value={form[param.key]}
                    onChange={(e) => handleChange(param.key, e.target.value)}
                    placeholder="0.00"
                    className="mt-1 h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-2.5 text-sm text-[var(--text-primary)]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border-primary)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 rounded-md bg-[#2563EB] px-4 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {submitting
                ? 'Saving...'
                : isEdit
                  ? `Save (${updateMethod})`
                  : 'Create Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
