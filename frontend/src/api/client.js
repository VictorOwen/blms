import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

export const api = axios.create({ baseURL, timeout: 15000 });

// Inject JWT from localStorage on every outgoing request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("blms.token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401, drop the (now-stale) token so the UI can prompt re-auth.
api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401) {
      localStorage.removeItem("blms.token");
      localStorage.removeItem("blms.user");
    }
    return Promise.reject(err);
  }
);
