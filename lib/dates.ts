import { realTodayInLagos } from "./clock";
import { getToday } from "./demo-date";

// Dates are plain "YYYY-MM-DD" strings in Lagos time. Maths runs in UTC so nothing shifts.

/**
 * Today for the app, in Lagos: the "pretend today" date when one is set in the browser,
 * else the real date. On the server use serverToday() (lib/server-today.ts), which reads the cookie.
 */
export function todayInLagos(): string {
  return getToday();
}

/** The real date. Sample deals are dated from this, so moving "pretend today" makes time pass. */
export { realTodayInLagos };

export function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from a to b (positive when b is later). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86_400_000);
}

/** "Sat 19 Dec" */
export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(iso + "T00:00:00Z"));
}

/** "19 Dec" */
export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(iso + "T00:00:00Z"));
}
