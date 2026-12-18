import type { DraftTone } from "./draft-types";
import type { ReminderStage } from "./reminders";

export type ReminderRequest = {
  stage: Exclude<ReminderStage, "paid">;
  tone: DraftTone;
  invoice: { number: string; brand: string; balance: number; dueOn: string };
};
export type OpenInvoice = { id: string; number: string; brand: string; balance: number };
export type AlertMatch = { invoice: OpenInvoice | null; amount: number | null; reason: string };
