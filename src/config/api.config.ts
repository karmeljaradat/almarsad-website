// src/config/api.config.ts
// ─── Central API configuration ───────────────────────────────────────────────
// All API calls should use these constants instead of defining BASE_URL locally.
//
// Usage:
//   import { API_BASE } from '@/config/api.config';
//   fetch(`${API_BASE}/Auth/Login`, { ... })
//
// The Vite dev proxy and Vercel rewrites both forward /api/* to the backend,
// so we never need to change this value between environments.

export const API_BASE = '/api';