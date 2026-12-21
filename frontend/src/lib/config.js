/**
 * Frontend runtime mode configuration.
 * Live backend is enabled by default in production.
 * Set VITE_USE_LIVE_BACKEND=false only for offline UI fixture testing.
 */
export const USE_LIVE_BACKEND =
  import.meta.env.VITE_USE_LIVE_BACKEND !== 'false';
