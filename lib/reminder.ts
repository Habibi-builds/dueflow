// Payment reminder drafter. Server only. Same provider switch, timeout, retries and error codes
// as analyze, draft and plan. Mock mode uses the hand-written fixtures in ai/reminder-mock.ts.

import { activeProvider, type ProviderName } from "./analyze";
import { AnalyzeError, type AnalyzeErrorCode, withTimeoutAndRetry } from "./ai/errors";
import { callGemini } from "./ai/gemini";
import { MOCK_DELAY_MS } from "./ai/mock";
import { callOpenRouter } from "./ai/openrouter";
import { longDate, mockReminder } from "./ai/reminder-mock";
import { REMINDER_GEMINI_SCHEMA, REMINDER_JSON_SCHEMA, reminderSystemPrompt, reminderUserMessage } from "./ai/reminder-prompt";
import { parseModelJson, ShapeError } from "./ai/schema";
import { isISODate } from "./demo-date";
import { DRAFT_TONES } from "./draft-types";
import { formatNaira } from "./format";
import type { ReminderRequest } from "./payments-types";
import { REMINDER_STAGES } from "./reminders";

export const REMINDER_MESSAGES: Record<AnalyzeErrorCode, string> = {
  timeout: "Writing the reminder took too long. Try again.",
  busy: "The AI is busy right now. Try again in a minute.",
  quota: "Dueflow has used up its AI limit for now. Try again later.",
  failed: "Couldn't write a reminder right now. Try again.",
};

/** Returns the checked request, or a short error to show. */
export function parseReminderRequest(body: unknown): ReminderRequest | string {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const i = (b.invoice && typeof b.invoice === "object" ? b.invoice : {}) as Record<string, unknown>;
  const ok =
    REMINDER_STAGES.includes(b.stage as never) && b.stage !== "paid" &&
    DRAFT_TONES.includes(b.tone as never) &&
    typeof i.number === "string" && /^INV-\d{4,20}$/.test(i.number) &&
    typeof i.brand === "string" && !!i.brand.trim() && i.brand.length <= 120 && !/[\r\n—]/.test(i.brand) &&
    typeof i.balance === "number" && Number.isSafeInteger(i.balance) && i.balance > 0 &&
    isISODate(i.dueOn);
  return ok ? (b as unknown as ReminderRequest) : "Check the stage, tone, invoice number, brand, positive balance and due date.";
}

export async function draftReminder(req: ReminderRequest): Promise<{ message: string; provider: ProviderName }> {
  const { provider } = activeProvider();
  try {
    return { message: checkReminder(await rawReminder(provider, req), req), provider };
  } catch (err) {
    if (err instanceof ShapeError) {
      console.error(`[reminder] ${provider} reply failed the check: ${err.message}`);
      throw new AnalyzeError("failed", REMINDER_MESSAGES.failed);
    }
    throw err;
  }
}

async function rawReminder(provider: ProviderName, req: ReminderRequest): Promise<unknown> {
  if (provider === "mock") {
    await new Promise((r) => setTimeout(r, MOCK_DELAY_MS));
    return { message: mockReminder(req) };
  }
  const system = reminderSystemPrompt(req);
  const user = reminderUserMessage(req);
  const text = await withTimeoutAndRetry(
    `reminder:${provider}`,
    (signal) =>
      provider === "gemini"
        ? callGemini({ system, user, schema: REMINDER_GEMINI_SCHEMA }, signal)
        : callOpenRouter({ system, user, schemaName: "payment_reminder", schema: REMINDER_JSON_SCHEMA }, signal),
    REMINDER_MESSAGES
  );
  return parseModelJson(text);
}

/**
 * The reminder's "check the agent" step. Removes em dashes, the stock opener and [placeholders].
 * Any naira amount other than the balance is an invented figure: the reply is rejected.
 * If the invoice number or balance is missing, a short line with them is added. Fixes are logged.
 */
export function checkReminder(raw: unknown, req: ReminderRequest): string {
  const value = raw && typeof raw === "object" ? (raw as { message?: unknown }).message : null;
  if (typeof value !== "string" || !value.trim()) throw new ShapeError("Reminder has no message.");
  const fixes: string[] = [];
  let message = value.trim();

  if (/—|\s–\s/.test(message)) {
    message = message.replace(/\s*—\s*/g, ", ").replace(/\s–\s/g, ", ");
    fixes.push("removed em dashes");
  }
  const opener = /^(.*?\b)?I hope (this|you|the) [^.!?]*(well|good health)[.!]?\s*/i;
  if (opener.test(message)) {
    message = message.replace(opener, "$1").trim();
    fixes.push("removed stock opener");
  }
  if (/\[[^\]]{1,30}\]/.test(message)) {
    message = message.replace(/\s*\[[^\]]{1,30}\]/g, "").replace(/\s+([,.!?])/g, "$1").trim();
    fixes.push("removed placeholders");
  }

  const balance = req.invoice.balance;
  const amounts = [...message.matchAll(/(?:₦|\bNGN\s?|\bN(?=\d))\s?(\d{1,3}(?:,\d{3})+|\d+)(k\b)?/gi)].map((m) =>
    Number(m[1].replace(/,/g, "")) * (m[2] ? 1000 : 1)
  );
  const wrong = amounts.filter((a) => a !== balance);
  if (wrong.length) throw new ShapeError(`Reminder mentions amounts not on the invoice: ${wrong.join(", ")}.`);

  const hasNumber = message.includes(req.invoice.number);
  const hasAmount = amounts.includes(balance);
  if (!hasNumber || !hasAmount) {
    message += ` (Invoice ${req.invoice.number}: ${formatNaira(balance)}, due ${longDate(req.invoice.dueOn)}.)`;
    fixes.push("added the invoice number and balance");
  }

  const words = message.split(/\s+/).length;
  if (words > 90) fixes.push(`long reply (${words} words)`);
  if (fixes.length) console.warn(`[reminder] Fixed the reminder: ${fixes.join("; ")}.`);
  return message;
}
