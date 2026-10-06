import { api } from './client'

export const childrenApi = {
  list: () => api.get('/children'),
  create: (data) => api.post('/children', data),
  update: (id, data) => api.put(`/children/${id}`, data),
  updateAvatar: (id, avatar) => api.put(`/children/${id}/avatar`, { avatar }),
  remove: (id) => api.delete(`/children/${id}`),
  setPin: (id, pin) => api.put(`/children/${id}/credentials`, { pin }),
}
