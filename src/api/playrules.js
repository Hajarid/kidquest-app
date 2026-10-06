import { api } from './client'

export const playrulesApi = {
  inbox: () => api.get('/playrules/inbox'),
  markRead: (id) => api.post(`/playrules/inbox/${id}/read`),
  list: () => api.get('/playrules'),
  create: (data) => api.post('/playrules', data),
  update: (id, data) => api.put(`/playrules/${id}`, data),
  remove: (id) => api.delete(`/playrules/${id}`),
  apply: (id, childId) => api.post(`/playrules/${id}/apply`, { childId }),

  activeRepair: (childId) => api.get(`/playrules/repairs/active${childId ? `?childId=${childId}` : ''}`),
  pendingRepairs: () => api.get('/playrules/repairs/pending'),
  chooseRepair: (repairId, label) => api.post(`/playrules/repairs/${repairId}/choose`, { label }),
  approveRepair: (repairId) => api.post(`/playrules/repairs/${repairId}/approve`),
  denyRepair: (repairId) => api.post(`/playrules/repairs/${repairId}/deny`),
}
