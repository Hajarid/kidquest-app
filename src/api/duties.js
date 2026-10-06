import { api } from './client'

function localDate() {
  return new Date().toLocaleDateString('en-CA')
}

export const dutiesApi = {
  list: () => api.get('/duties'),
  create: (data) => api.post(`/duties?date=${localDate()}`, data),
  update: (id, data) => api.put(`/duties/${id}`, data),
  remove: (id) => api.delete(`/duties/${id}?date=${localDate()}`),
}
