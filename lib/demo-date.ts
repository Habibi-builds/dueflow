// "Pretend today" for the demo. Saved in localStorage and mirrored in a cookie, so server-rendered
// pages and API routes see the same date as the browser. Safe to import from client and server.

import { realTodayInLagos } from "./clock";

const KEY = "dueflow.demoToday.v1";
export const DEMO_COOKIE = "dueflow_demo_today";

export function isISODate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** The pretend date if one is set in this browser, else null. Always null on the server. */
export function getDemoDate(): string | null {
  try {
    const saved = window.localStorage.getItem(KEY);
    if (isISODate(saved)) return saved;
  } catch {
    /* SSR, private mode or unavailable storage */
  }
  try {
    const cookie = document.cookie.split("; ").find((c) => c.startsWith(DEMO_COOKIE + "="));
    const value = cookie?.slice(DEMO_COOKIE.length + 1);
    if (isISODate(value)) return value;
  } catch {
    /* no document */
  }
  return null;
}

/** Today for the app: the pretend date in the browser if set, else the real Lagos date. */
export function getToday(): string {
  return getDemoDate() ?? realTodayInLagos();
}

/** null resets the override. False means the date was invalid or storage failed. */
export function setDemoDate(value: string | null): boolean {
  if (value !== null && !isISODate(value)) return false;
  try {
    if (value === null) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, value);
  } catch {
    return false;
  }
  try {
    document.cookie =
      value === null
        ? `${DEMO_COOKIE}=; path=/; max-age=0; samesite=lax`
        : `${DEMO_COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
  } catch {
    /* no document (tests): localStorage still holds it */
  }
  return true;
}
