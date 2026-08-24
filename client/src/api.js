const BASE = '/api';

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && typeof options.body !== 'string' && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(BASE + path, { ...options, headers });
  if (!res.ok) {
    let msg = `Erro ${res.status}`;
    try {
      const data = await res.json();
      if (data.error) msg = data.error;
    } catch { /* ignore */ }
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return null;
  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json') ? res.json() : res.text();
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  del: (path) => request(path, { method: 'DELETE' }),
  upload: (path, formData) => request(path, { method: 'POST', body: formData }),

  dashboard: () => api.get('/dashboard'),
  reports: (which) => api.get(`/reports/${which}`),
  search: (q) => api.get(`/search?q=${encodeURIComponent(q)}`),

  clients: (params = '') => api.get(`/clients${params}`),
  properties: (params = '') => api.get(`/properties${params}`),
  owners: (params = '') => api.get(`/owners${params}`),
  tasks: (params = '') => api.get(`/tasks${params}`),
  visits: (params = '') => api.get(`/visits${params}`),
  proposals: (params = '') => api.get(`/proposals${params}`),
  documents: (params = '') => api.get(`/documents${params}`),
  leases: (params = '') => api.get(`/leases${params}`),
  commissions: (params = '') => api.get(`/commissions${params}`),
  campaigns: (params = '') => api.get(`/campaigns${params}`),
  messages: (params = '') => api.get(`/messages${params}`),
  notifications: () => api.get('/notifications'),
  settings: () => api.get('/settings'),
};

export function buildQuery(obj) {
  const parts = [];
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && v !== '') parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  }
  return parts.length ? '?' + parts.join('&') : '';
}
