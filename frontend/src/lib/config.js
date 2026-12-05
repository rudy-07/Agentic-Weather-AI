/**
 * Frontend runtime mode configuration.
 * Sample mode is enabled by default while backend integration is postponed.
 * Set VITE_USE_LIVE_BACKEND=true in a local env file to re-enable API calls.
 */
export const USE_LIVE_BACKEND =
  import.meta.env.VITE_USE_LIVE_BACKEND === 'true';
