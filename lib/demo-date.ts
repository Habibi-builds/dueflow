import { todayInLagos } from "./dates";

const KEY = "dueflow.demoToday.v1";
export function isISODate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
export function getToday(): string {
  try {
    const saved = window.localStorage.getItem(KEY);
    if (isISODate(saved)) return saved;
  } catch { /* SSR, private mode or unavailable storage: use Lagos today. */ }
  return todayInLagos();
}
/** null resets the override. False means the date was invalid or storage failed. */
export function setDemoDate(value: string | null): boolean {
  if (value !== null && !isISODate(value)) return false;
  try {
    if (value === null) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, value);
    return true;
  } catch { return false; }
}
