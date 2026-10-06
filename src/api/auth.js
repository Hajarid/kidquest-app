import { api } from './client'

export const authApi = {
  register: (data) =>
    api.post('/auth/register', data),

  login: (email, password) =>
    api.post('/auth/login', { email, password }),

  childLogin: (username, password) =>
    api.post('/auth/child-login', { username, password }),

  me: () => api.get('/auth/me'),

  updatePin: (pin) => api.put('/auth/pin', { pin }),

  verifyPin: (pin) => api.post('/auth/verify-pin', { pin }),

  setupPin: (pin) => api.post('/auth/pin/setup', { pin }),

  recoverPin: (recoveryCode, newPin) => api.post('/auth/pin/recover', { recoveryCode, newPin }),

  exportData: () => api.get('/auth/export'),

  deleteAccount: () => api.delete('/auth/account'),
}
