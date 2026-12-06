const DIRECT_API_BASE = 'https://jal-ahar-db.onrender.com';

// Prefer same-origin (/health, /api/...) via Vite proxy or Vercel rewrites
// to avoid third-party ERR_BLOCKED_BY_CLIENT rules, with automatic fallback
// to the direct Render URL if the host does not proxy API routes.
let resolvedBase = '';

export class ApiClientError extends Error {
  constructor(message, { status = 500, details = null } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details;
  }
}

function buildQueryString(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

async function fetchWithBase(base, path, { method = 'GET', body, params } = {}) {
  const url = `${base}${path}${buildQueryString(params)}`;
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson
    ? await response.json()
    : await response.text().then((t) => (t ? { error: t } : null));

  return { response, isJson, payload };
}

async function request(path, options = {}) {
  let result;
  try {
    result = await fetchWithBase(resolvedBase, path, options);
  } catch (err) {
    // If same-origin proxy failed at network/extension level, try direct Render URL
    if (resolvedBase === '') {
      try {
        result = await fetchWithBase(DIRECT_API_BASE, path, options);
        resolvedBase = DIRECT_API_BASE;
      } catch (directErr) {
        throw new ApiClientError(
          directErr?.message || 'Unable to reach Jal-Ahar backend server',
          { status: 0 }
        );
      }
    } else {
      throw new ApiClientError(
        err?.message || 'Unable to reach Jal-Ahar backend server',
        { status: 0 }
      );
    }
  }

  // If same-origin host returned non-JSON (e.g., static 404 HTML without rewrites), switch to direct Render URL
  if (resolvedBase === '' && !result.isJson) {
    try {
      const directResult = await fetchWithBase(DIRECT_API_BASE, path, options);
      resolvedBase = DIRECT_API_BASE;
      result = directResult;
    } catch (directErr) {
      throw new ApiClientError(
        directErr?.message || 'Unable to reach Jal-Ahar backend server',
        { status: 0 }
      );
    }
  }

  const { response, payload } = result;
  if (!response.ok) {
    throw new ApiClientError(
      payload?.error || `Request failed with status ${response.status}`,
      {
        status: response.status,
        details: payload?.details ?? null,
      }
    );
  }

  return payload;
}

export const waterApi = {
  async getHealth() {
    try {
      return await request('/health');
    } catch (err) {
      // Some browser ad-blockers block "/health" paths specifically (ERR_BLOCKED_BY_CLIENT).
      // Verify backend reachability via /api/records/thresholds before reporting offline.
      if (err?.status === 0) {
        const fallback = await request('/api/records/thresholds');
        if (fallback?.success) {
          return {
            status: 'ok',
            database: 'connected',
            dbName: 'Jal-Ahar-db',
            collection: 'c1',
            timestamp: new Date().toISOString(),
          };
        }
      }
      throw err;
    }
  },

  listRecords(params = {}) {
    return request('/api/records', { params });
  },

  getRecordById(id, { includeQuality = true } = {}) {
    return request(`/api/records/${encodeURIComponent(id)}`, {
      params: includeQuality ? undefined : { includeQuality: 'false' },
    });
  },

  createRecord(record) {
    return request('/api/records', { method: 'POST', body: record });
  },

  replaceRecord(id, record) {
    return request(`/api/records/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: record,
    });
  },

  updateRecord(id, partialRecord) {
    return request(`/api/records/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: partialRecord,
    });
  },

  deleteRecord(id) {
    return request(`/api/records/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  bulkInsertRecords(recordsOrPayload, { ordered = false } = {}) {
    return request('/api/records/bulk', {
      method: 'POST',
      params: ordered ? { ordered: 'true' } : undefined,
      body: recordsOrPayload,
    });
  },

  seedRecords(options = {}) {
    return request('/api/records/seed', {
      method: 'POST',
      body: options,
    });
  },

  getStats(params = {}) {
    return request('/api/records/stats', { params });
  },

  getThresholds() {
    return request('/api/records/thresholds');
  },
};
