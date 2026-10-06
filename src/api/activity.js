import { api } from './client'

export const activityApi = {
  getLog: () => api.get('/activity-log'),
  deleteEntry: (id) => api.delete(`/activity-log/${id}`),
}
