import type { Deal } from "./sample-deals";
import type { Invoice } from "./invoice";
import { daysBetween } from "./dates";

export const REMINDER_STAGES = ["upcoming", "due_today", "late_3", "late_7", "late_14", "paid"] as const;
export type ReminderStage = typeof REMINDER_STAGES[number];
/** null means no reminder is scheduled, including days 1-2 late and unknown fees. */
export function reminderStage(deal: Deal, invoice: Invoice, today: string): ReminderStage | null {
  if (deal.status === "paid" || (deal.fee !== null && invoice.paid >= deal.fee)) return "paid";
  if (invoice.balance === null || invoice.balance <= 0) return null;
  const days = daysBetween(invoice.dueOn, today);
  if (days >= 14) return "late_14";
  if (days >= 7) return "late_7";
  if (days >= 3) return "late_3";
  if (days === 0) return "due_today";
  if (days === -2 || days === -1) return "upcoming";
  return null;
}
export const STAGE_LABEL: Record<ReminderStage, string> = {
  upcoming: "Due soon", due_today: "Due today", late_3: "Polite reminder", late_7: "Firm reminder", late_14: "Final notice", paid: "Paid",
};
