// In development Vite proxies /api to Flask. Production hosts need to point
// this at the deployed API origin (for example, https://api.example.com/api).
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const err = await res.json()
      if (err.detail) message = err.detail
    } catch {
      // ignore non-json error body
    }
    throw new Error(message)
  }
  return res.json()
}

export const api = {
  getHealth: () => request('/health'),
  getDashboard: () => request('/dashboard'),
  getAdaptiveState: () => request('/adaptive/state'),
  getLearningPath: () => request('/learning-path'),
  completeModule: (moduleId, score = 92) =>
    request('/learning-path/complete', {
      method: 'POST',
      body: JSON.stringify({ module_id: moduleId, score }),
    }),
  getResources: (params = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'All') qs.set(k, v)
    })
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return request(`/aggregator/resources${suffix}`)
  },
  ingestResource: (data) =>
    request('/aggregator/ingest', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  toggleBookmark: (id) => request(`/resources/${id}/bookmark`, { method: 'POST' }),
  getProgress: () => request('/progress'),
  logStudy: (subject, minutes) =>
    request('/progress/log-study', {
      method: 'POST',
      body: JSON.stringify({ subject, minutes }),
    }),
  getAssignments: (params = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'All' && v !== 'all') qs.set(k, v)
    })
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return request(`/assignments${suffix}`)
  },
  createAssignment: (data) =>
    request('/assignments', { method: 'POST', body: JSON.stringify(data) }),
  updateAssignment: (id, data) =>
    request(`/assignments/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  getAnalytics: () => request('/analytics/realtime'),
  postTelemetry: (data) =>
    request('/telemetry/event', { method: 'POST', body: JSON.stringify(data) }),
  getPracticeQuestions: (params = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'All') qs.set(k, v)
    })
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return request(`/practice/questions${suffix}`)
  },
  submitPractice: (subject, answers) =>
    request('/practice/submit', {
      method: 'POST',
      body: JSON.stringify({ subject, answers }),
    }),
  getProfile: () => request('/profile'),
  updateProfile: (data) =>
    request('/profile', { method: 'PUT', body: JSON.stringify(data) }),
  getSettings: () => request('/settings'),
  updateSettings: (data) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(data) }),
  getStudentPlan: () => request('/student/plan'),
  updateStudentPlan: (data) =>
    request('/student/plan', { method: 'PUT', body: JSON.stringify(data) }),
  adminLogin: (email, password) =>
    request('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  adminLogout: (token) =>
    request('/admin/logout', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  getAdminStudents: (token) =>
    request('/admin/students', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  guideStudent: (studentId, data, token) =>
    request(`/admin/students/${studentId}/guide`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(data),
    }),
  search: (q) => request(`/search?q=${encodeURIComponent(q)}`),
  getNotifications: () => request('/notifications'),
  markNotificationsRead: () => request('/notifications/read', { method: 'POST' }),
  getMessages: () => request('/messages'),
  sendMessage: (content) =>
    request('/messages', {
      method: 'POST',
      body: JSON.stringify({ sender: 'Ananya Sharma', role: 'Student', content }),
    }),
}
