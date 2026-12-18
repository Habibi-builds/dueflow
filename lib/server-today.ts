// Server-only: today for server pages and API routes, honouring the "pretend today" cookie.

import { cookies } from "next/headers";
import { realTodayInLagos } from "./clock";
import { DEMO_COOKIE, isISODate } from "./demo-date";

export function serverToday(): string {
  const value = cookies().get(DEMO_COOKIE)?.value;
  return isISODate(value) ? value : realTodayInLagos();
}

export function serverDemoActive(): boolean {
  return isISODate(cookies().get(DEMO_COOKIE)?.value);
}
