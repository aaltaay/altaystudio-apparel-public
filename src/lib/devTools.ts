/** Dev-only routes/tools (email test, etc.) — off in production unless explicitly enabled. */
export function isDevToolsEnabled(): boolean {
  return import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEV_TOOLS === "true";
}
