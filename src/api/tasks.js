import { api } from './client'

export const tasksApi = {
  getToday: (childId) => {
    const localDate = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD
    return api.get(`/tasks/${childId}/today?date=${localDate}`)
  },
  markDone: (taskId) => api.post(`/tasks/${taskId}/done`),
  approve: (taskId) => api.post(`/tasks/${taskId}/approve`),
  reject: (taskId, reason) => api.post(`/tasks/${taskId}/reject`, { reason }),
  getPending: () => api.get('/tasks/pending'),
  resetToday: (childId) => {
    const localDate = new Date().toLocaleDateString('en-CA')
    return api.post(`/tasks/${childId}/reset?date=${localDate}`)
  },
}
