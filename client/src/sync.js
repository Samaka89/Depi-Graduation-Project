import { useEffect, useRef } from "react";

const EVENT_NAME = "gaya_loop_sync";
const STORAGE_KEY = "gaya_sync_ts";
const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(EVENT_NAME) : null;

/**
 * Broadcasts a data/session mutation across both the current tab and other open tabs.
 */
export function notifyDataChanged(scope = "all") {
  const payload = { scope, ts: Date.now() };
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: payload }));
  channel?.postMessage(payload);
  try {
    localStorage.setItem(STORAGE_KEY, String(payload.ts));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Runs `loader` immediately on dependency changes and automatically refreshes on
 * in-tab mutations, cross-tab sync events, window focus, tab visibility, and interval.
 */
export function useAutoRefresh(loader, deps = [], intervalMs = 15000, scopeFilter = null) {
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    let alive = true;
    const run = () => {
      if (!alive || document.visibilityState === "hidden") return;
      Promise.resolve(loaderRef.current()).catch(() => {});
    };

    Promise.resolve(loaderRef.current()).catch(() => {});

    const onSync = (e) => {
      const scope = e?.detail?.scope || e?.data?.scope || "all";
      if (!scopeFilter || scope === "all" || scope === scopeFilter) {
        run();
      }
    };
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY || e.key === "gaya_user_token" || e.key === "gaya_admin_token") {
        run();
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") run();
    };

    window.addEventListener(EVENT_NAME, onSync);
    window.addEventListener("focus", run);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisible);
    channel?.addEventListener("message", onSync);

    const timer = intervalMs > 0 ? setInterval(run, intervalMs) : null;

    return () => {
      alive = false;
      window.removeEventListener(EVENT_NAME, onSync);
      window.removeEventListener("focus", run);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisible);
      channel?.removeEventListener("message", onSync);
      if (timer) clearInterval(timer);
    };
  }, deps);
}
