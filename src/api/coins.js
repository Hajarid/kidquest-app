import { api } from './client'

export const coinsApi = {
  adjust: (childId, amount, reason) => api.post('/coins/adjust', { childId, amount, reason }),
  set: (childId, value, reason) => api.post('/coins/set', { childId, value, reason }),
}
