const BASE = '/api'
const TOKEN_KEY = 'sp_token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

function authHeaders() {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { ...options.headers, ...authHeaders() },
  })
  if (res.status === 401) {
    clearToken()
    window.location.href = '/login'
    throw new Error('Unauthorized')
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(text || `HTTP ${res.status}`)
  }
  return res.json()
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export const fetchSetupStatus = () => request('/auth/setup-status')

export const apiRegister = (email, password) =>
  request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

export const apiLogin = (email, password) =>
  request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

export const fetchMe = () => request('/auth/me')

// ── Statuses ─────────────────────────────────────────────────────────────────

export const fetchStatuses = () => request('/statuses')

export const fetchStatus = (id) => request(`/statuses/${id}`)

export const fetchUptime = (id, { hours = 24, limit = 90 } = {}) =>
  request(`/statuses/${id}/uptime?hours=${hours}&limit=${limit}`)

export const createStatus = (data) =>
  request('/statuses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

export const updateStatus = (id, data) =>
  request(`/statuses/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

export const deleteStatus = (id) =>
  request(`/statuses/${id}`, { method: 'DELETE' })
