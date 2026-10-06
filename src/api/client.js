const BASE = '/api'

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('kq-token')
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    // A dead token (expired 30-day JWT, rotated server secret) makes every
    // call fail — clear it and land on /login instead of a broken app.
    // Login endpoints legitimately 401 on wrong credentials, so they're exempt.
    const isCredentialCheck = path.startsWith('/auth/login')
      || path.startsWith('/auth/child-login')
      || path.startsWith('/auth/register')
    if (res.status === 401 && token && !isCredentialCheck) {
      localStorage.removeItem('kq-token')
      if (window.location.pathname !== '/login') window.location.assign('/login')
    }
    const err = new Error(data.error || `Request failed (${res.status})`)
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

export const api = {
  get: (path) => apiFetch(path),
  post: (path, body) => apiFetch(path, { method: 'POST', body }),
  put: (path, body) => apiFetch(path, { method: 'PUT', body }),
  delete: (path) => apiFetch(path, { method: 'DELETE' }),
}
