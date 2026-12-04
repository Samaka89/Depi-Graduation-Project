// ============================================================================
// SHARED API CLIENTS
//   - Customer `api()` (fetch + user token): HABIBA / SAMA / MOHAMED
//   - Admin `adminApi` (axios + isolated admin token): YOUSSEF (END POINT admin) & ZEYAD
// ============================================================================
import axios from "axios";
import { notifyDataChanged } from "./sync";

const API =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? "/api" : "http://localhost:5000/api");

export const getUserToken = () => localStorage.getItem("gaya_user_token");
export const getAdminToken = () => localStorage.getItem("gaya_admin_token");

export async function api(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (getUserToken()) {
    headers.Authorization = `Bearer ${getUserToken()}`;
  }

  const res = await fetch(API + path, {
    cache: "no-store",
    ...options,
    credentials: "include",
    headers,
  });
  const data = await res.json().catch(() => ({ message: "Invalid server response" }));

  if (!res.ok) {
    const err = new Error(data.message || "Request failed");
    err.data = data;
    throw err;
  }

  const method = (options.method || "GET").toUpperCase();
  if (method !== "GET") {
    const isAuth = path.startsWith("/auth/");
    notifyDataChanged(isAuth ? "auth" : "data");
  }

  return data;
}

// ── YOUSSEF: Isolated Admin Endpoint Client (adminApi) ───────────────────────
export const adminApi = axios.create({
  baseURL: API,
  withCredentials: true,
  headers: { "Cache-Control": "no-cache" },
});

adminApi.interceptors.request.use((config) => {
  const token = getAdminToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

adminApi.interceptors.response.use((response) => {
  const method = (response.config?.method || "get").toLowerCase();
  if (method !== "get") {
    const isAuth = String(response.config?.url || "").startsWith("/auth/");
    notifyDataChanged(isAuth ? "auth" : "data");
  }
  return response;
});
