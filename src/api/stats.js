import { api } from './client'

export const statsApi = {
  getEarned: (childId, { unit = 'month', limit = 6 } = {}) =>
    api.get(`/stats/earned?childId=${childId}&unit=${unit}&limit=${limit}`),
}
