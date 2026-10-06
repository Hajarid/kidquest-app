import { apiFetch } from './client'

// The admin area uses its own login token, kept only for this browser tab.
const adminHeaders = () => ({ Authorization: `Bearer ${sessionStorage.getItem('kq-admin-token') || ''}` })

export const adminApi = {
  login: (username, password) => apiFetch('/admin/session', { method: 'POST', body: { username, password } }),
  listUsers: () => apiFetch('/admin/users', { headers: adminHeaders() }),
  approveUser: (id) => apiFetch(`/admin/users/${id}/approve`, { method: 'POST', headers: adminHeaders() }),
}
