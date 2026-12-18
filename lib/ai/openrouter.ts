// OpenRouter provider (plain fetch, no SDK). Returns the model's raw JSON text.
// Notes from OpenRouter's docs for Claude Haiku 5.5 (checked Dec 2026):
// - No temperature/top_p/top_k: non-default values are rejected with a 400.
// - Thinking is on by default; turned off here to keep calls inside the 25s limit.
// - require_parameters routes only to endpoints that support structured outputs.

import { ProviderError } from "./errors";
import { JSON_ONLY_RULE } from "./prompt";

export const DEFAULT_OPENROUTER_MODEL = "anthropic/claude-haiku-5.5";
const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

export function openRouterModel(): string {
  return process.env.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL;
}

type ChatResponse = {
  choices?: { message?: { content?: unknown } }[];
  error?: { code?: number | string; message?: string };
};

/** A provider-neutral request: instructions, the user turn, and the JSON Schema the reply must match. */
export type JsonRequest = { system: string; user: string; schemaName: string; schema: object };

export async function callOpenRouter(req: JsonRequest, signal: AbortSignal): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new ProviderError(0, "OPENROUTER_API_KEY is not set. Add it to .env.local.", false);

  const res = await fetch(ENDPOINT, {
    method: "POST",
    signal,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "X-Title": "Dueflow",
    },
    body: JSON.stringify({
      model: openRouterModel(),
      messages: [
        { role: "system", content: `${req.system}\n\n${JSON_ONLY_RULE}` },
        { role: "user", content: req.user },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: req.schemaName, strict: true, schema: req.schema },
      },
      provider: { require_parameters: true },
      reasoning: { enabled: false },
      max_tokens: 2000,
    }),
  });

  const body = (await res.json().catch(() => null)) as ChatResponse | null;

  // Errors come back as { error: { code, message } }, normally with a matching HTTP status.
  if (!res.ok || body?.error) {
    const status = res.ok ? Number(body?.error?.code) || 502 : res.status;
    throw new ProviderError(status, `OpenRouter ${status}: ${body?.error?.message ?? res.statusText}`, status !== 400 && status !== 401 && status !== 403 && status !== 404);
  }

  const content = body?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new ProviderError(502, "OpenRouter returned no message content.");
  }
  return content;
}
