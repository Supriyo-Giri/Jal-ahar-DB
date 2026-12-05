const API_BASE = 'https://jal-ahar-db.onrender.com';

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

async function request(path, { method = 'GET', body, params } = {}) {
  const url = `${API_BASE}${path}${buildQueryString(params)}`;
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new ApiClientError(
      err?.message || 'Unable to reach Jal-Ahar backend server',
      { status: 0 }
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = text ? { error: text } : null;
  }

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
  getHealth() {
    return request('/health');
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

  listAlerts(params = {}) {
    return request('/api/records/alerts', { params });
  },

  getStats(params = {}) {
    return request('/api/records/stats', { params });
  },

  getThresholds() {
    return request('/api/records/thresholds');
  },
};
