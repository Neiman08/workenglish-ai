// ================================================================
// WorkEnglish AI — Frontend API Client
// ================================================================
// Empty string = relative path, goes through Vite proxy to backend (5001)
const API_BASE = import.meta.env.VITE_API_URL || '';

export const token = {
  get: () => localStorage.getItem('we_token'),
  set: (t) => localStorage.setItem('we_token', t),
  clear: () => localStorage.removeItem('we_token'),
};

async function req(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const t = token.get();
  if (t) headers['Authorization'] = `Bearer ${t}`;
  const res = await fetch(`${API_BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Network error' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  try {
    return await res.json();
  } catch {
    console.error(`[api] Respuesta no-JSON de ${path} (status ${res.status}) — revisa VITE_API_URL / CORS`);
    throw new Error('No se pudo conectar con el servidor. Intenta de nuevo.');
  }
}

const get = (path) => req('GET', path);
const post = (path, body) => req('POST', path, body);

export const auth = {
  register: (data) => post('/api/auth/register', data),
  login: (data) => post('/api/auth/login', data),
  me: () => get('/api/auth/me'),
  setOnboardingGoal: (mainGoal) => post('/api/auth/onboarding/goal', { mainGoal }),
  completeOnboarding: (data) => post('/api/auth/onboarding/complete', data),
  updateProfile: (data) => req('PATCH', '/api/auth/profile', data),
};

export const ai = {
  levelTest: (data) => post('/api/ai/level-test', data),
  chat: (data) => post('/api/ai/chat', data),
  correction: (data) => post('/api/ai/correction', data),
  startConversation: (data) => post('/api/ai/start-conversation', data),
  translate: (data) => post('/api/ai/translate', data),
  hint: (data) => post('/api/ai/hint', data),
  sessionSummary: (data) => post('/api/ai/session-summary', data),
  explain: (data) => post('/api/ai/explain', data),
  suggestReplies: (data) => post('/api/ai/suggest-replies', data),
  createScenario: (data) => post('/api/ai/create-scenario', data),
  helpMeUnderstand: (data) => post('/api/ai/help-me-understand', data),
  coach: (data) => post('/api/ai/coach', data),
};

export const stats = {
  dashboard: () => get('/api/stats/dashboard'),
  completeConversation: (data) => post('/api/stats/complete-conversation', data),
};

export const health = () => get('/health');
