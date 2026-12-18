// Shared error handling, timeout and retry for every AI provider.

export const ANALYZE_TIMEOUT_MS = 25_000;
const RETRY_DELAYS_MS = [1500, 4000];

export type AnalyzeErrorCode = "timeout" | "busy" | "quota" | "failed";

/** An error with a short message that is safe to show in the UI. */
export class AnalyzeError extends Error {
  constructor(public code: AnalyzeErrorCode, message: string) {
    super(message);
    this.name = "AnalyzeError";
  }
}

export const MESSAGES: Record<AnalyzeErrorCode, string> = {
  timeout: "Reading the chat took too long. Try again.",
  busy: "The AI is busy right now. Try again in a minute.",
  quota: "Dueflow has used up its AI limit for now. Try again later.",
  failed: "Couldn't read the message right now. Try again.",
};

/** What a provider throws for an HTTP or setup failure. status 0 = not an HTTP error. */
export class ProviderError extends Error {
  constructor(public status: number, message: string, public retryable = true) {
    super(message);
    this.name = "ProviderError";
  }
}

type Kind = "quota" | "busy" | "failed";

function classify(err: unknown): Kind {
  if (!(err instanceof ProviderError) || !err.retryable) return "failed";
  // Daily quotas (Gemini free tier, OpenRouter free models) and no credits won't clear in seconds.
  if (err.status === 402) return "quota";
  if (err.status === 429 && /per.?day|daily/i.test(err.message)) return "quota";
  if ([429, 502, 503, 529].includes(err.status)) return "busy";
  return "failed";
}

/**
 * Runs one provider call with one overall deadline (ANALYZE_TIMEOUT_MS, retries included).
 * Retries when the provider is overloaded or rate limited, if there is time left.
 */
export async function withTimeoutAndRetry<T>(
  label: string,
  call: (signal: AbortSignal) => Promise<T>,
  messages: Record<AnalyzeErrorCode, string> = MESSAGES
): Promise<T> {
  const controller = new AbortController();
  const deadline = Date.now() + ANALYZE_TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), ANALYZE_TIMEOUT_MS);

  try {
    for (let attempt = 0; ; attempt++) {
      try {
        return await call(controller.signal);
      } catch (err) {
        if (controller.signal.aborted) {
          console.warn(`[ai] ${label} timed out after ${ANALYZE_TIMEOUT_MS / 1000}s`);
          throw new AnalyzeError("timeout", messages.timeout);
        }
        const kind = classify(err);
        const detail = err instanceof Error ? err.message.slice(0, 400) : String(err);
        if (kind === "quota") {
          console.error(`[ai] ${label} quota or credits used up: ${detail}`);
          throw new AnalyzeError("quota", messages.quota);
        }
        if (kind === "failed") {
          console.error(`[ai] ${label} call failed:`, err);
          throw new AnalyzeError("failed", messages.failed);
        }
        const wait = RETRY_DELAYS_MS[attempt];
        if (wait === undefined || Date.now() + wait >= deadline) {
          console.warn(`[ai] ${label} still busy after ${attempt + 1} attempt(s), giving up`);
          throw new AnalyzeError("busy", messages.busy);
        }
        console.warn(`[ai] ${label} busy (${(err as ProviderError).status}), retrying in ${wait}ms: ${detail}`);
        await new Promise((r) => setTimeout(r, wait));
      }
    }
  } finally {
    clearTimeout(timer);
  }
}
