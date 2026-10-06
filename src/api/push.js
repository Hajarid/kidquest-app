import { api } from './client'

export const pushApi = {
  getKey: () => api.get('/push/key'),
  subscribe: (subscription) => api.post('/push/subscribe', { subscription }),
  unsubscribe: (endpoint) => api.post('/push/unsubscribe', { endpoint }),
}
