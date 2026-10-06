import { api } from './client'

export const rewardsApi = {
  list: () => api.get('/rewards'),
  create: (data) => api.post('/rewards', data),
  update: (id, data) => api.put(`/rewards/${id}`, data),
  remove: (id) => api.delete(`/rewards/${id}`),
  redeem: (rewardId, childId) => api.post(`/rewards/${rewardId}/redeem`, { childId }),
  listRedeemed: () => api.get('/rewards/redeemed'),
  markGiven: (redemptionId) => api.put(`/rewards/redeemed/${redemptionId}/given`),
  approveUse: (redemptionId) => api.post(`/rewards/redeemed/${redemptionId}/approve`),
  denyUse: (redemptionId) => api.post(`/rewards/redeemed/${redemptionId}/deny`),
  receive: (redemptionId) => api.post(`/rewards/redeemed/${redemptionId}/receive`),
}
