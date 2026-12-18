// The real calendar date in Lagos, "YYYY-MM-DD". Kept apart from dates.ts so demo-date can use it
// without a circular import.

export function realTodayInLagos(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
