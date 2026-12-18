// Matches a pasted bank alert to an open invoice. Server only.
// Mock mode: the rule-based matcher in match-alert.ts. Live: the AI reads the alert, then
// verifyMatch checks its answer against the alert text and the open invoices before anything is shown.
// Nothing is ever marked paid here; the creator confirms.

import { activeProvider, type ProviderName } from "./analyze";
import { AnalyzeError, type AnalyzeErrorCode, withTimeoutAndRetry } from "./ai/errors";
import { callGemini } from "./ai/gemini";
import { MATCH_GEMINI_SCHEMA, MATCH_JSON_SCHEMA, MATCH_SYSTEM_PROMPT, matchUserMessage } from "./ai/match-alert-prompt";
import { MOCK_DELAY_MS } from "./ai/mock";
import { callOpenRouter } from "./ai/openrouter";
import { parseModelJson, ShapeError } from "./ai/schema";
import { formatNaira } from "./format";
import { matchAlert } from "./match-alert";
import type { AlertMatch, OpenInvoice } from "./payments-types";

export const MATCH_MESSAGES: Record<AnalyzeErrorCode, string> = {
  timeout: "Reading the alert took too long. Try again.",
  busy: "The AI is busy right now. Try again in a minute.",
  quota: "Dueflow has used up its AI limit for now. Try again later.",
  failed: "Couldn't read this alert right now. Try again.",
};

const NO_MATCH = "No match. Check the credit amount and invoice reference or brand.";

export async function matchPayment(text: string, invoices: OpenInvoice[]): Promise<AlertMatch & { provider: ProviderName }> {
  const { provider } = activeProvider();
  if (provider === "mock") {
    await new Promise((r) => setTimeout(r, MOCK_DELAY_MS));
    return { ...matchAlert(text, invoices), provider };
  }
  try {
    const raw = parseModelJson(
      await withTimeoutAndRetry(
        `match-alert:${provider}`,
        (signal) =>
          provider === "gemini"
            ? callGemini({ system: MATCH_SYSTEM_PROMPT, user: matchUserMessage(text, invoices), schema: MATCH_GEMINI_SCHEMA }, signal)
            : callOpenRouter(
                { system: MATCH_SYSTEM_PROMPT, user: matchUserMessage(text, invoices), schemaName: "alert_match", schema: MATCH_JSON_SCHEMA },
                signal
              ),
        MATCH_MESSAGES
      )
    );
    return { ...verifyMatch(raw, text, invoices), provider };
  } catch (err) {
    if (err instanceof ShapeError) {
      console.error(`[match-alert] ${provider} returned the wrong shape: ${err.message}`);
      throw new AnalyzeError("failed", MATCH_MESSAGES.failed);
    }
    throw err;
  }
}

/**
 * "Check the agent" for alert matching. The AI's pick only stands if:
 * the alert is a credit, the invoice is one of the open ones, the amount equals its full balance,
 * that amount is written in the alert, and the alert names the brand or invoice (or no other open
 * invoice has the same balance). Anything else becomes "No match". Rejections are logged.
 */
export function verifyMatch(raw: unknown, text: string, invoices: OpenInvoice[]): AlertMatch {
  if (!raw || typeof raw !== "object") throw new ShapeError("Match is not an object.");
  const r = raw as { is_credit?: unknown; amount?: unknown; invoice_number?: unknown; reason?: unknown };
  if (typeof r.is_credit !== "boolean") throw new ShapeError("is_credit missing.");
  const reject = (why: string): AlertMatch => {
    console.warn(`[match-alert] Rejected the AI's match: ${why}`);
    return { invoice: null, amount: null, reason: NO_MATCH };
  };

  if (!r.is_credit || typeof r.amount !== "number" || typeof r.invoice_number !== "string") {
    return { invoice: null, amount: null, reason: NO_MATCH };
  }
  if (/\bdebit(?:ed)?\b/i.test(text) && !/\bcredit(?:ed)?\b/i.test(text)) return reject("the alert is a debit");
  const invoice = invoices.find((i) => i.number === r.invoice_number);
  if (!invoice) return reject(`${r.invoice_number} is not an open invoice`);
  if (r.amount !== invoice.balance) return reject(`amount ${r.amount} is not the balance ${invoice.balance}`);
  const plain = text.replace(/(\d),(?=\d{3}\b)/g, "$1");
  if (!new RegExp(`(?<![\\d.])${invoice.balance}(?:\\.0{1,2})?(?![\\d])`).test(plain)) {
    return reject(`${invoice.balance} is not written in the alert`);
  }
  const named = text.toLowerCase().includes(invoice.brand.toLowerCase()) || new RegExp(`\\b${invoice.number}\\b`, "i").test(text);
  const sameBalance = invoices.filter((i) => i.balance === invoice.balance).length;
  if (!named && sameBalance > 1) return reject("the alert doesn't name the brand or invoice, and another invoice has the same balance");

  return {
    invoice,
    amount: invoice.balance,
    reason: `Credit of ${formatNaira(invoice.balance)} matches ${invoice.number}${named ? ` from ${invoice.brand}` : ""}.`,
  };
}
