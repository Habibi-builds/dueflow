// Deal analyzer: sends a brand's message to the configured AI provider and gets structured JSON back.
// Server only. Never import this from a client component.
//
// AI_MOCK=true        -> saved fixtures, no API call (dev default)
// AI_PROVIDER=openrouter (default) -> Claude Haiku via OpenRouter
// AI_PROVIDER=gemini  -> Gemini
//
// Every provider's output goes through the same steps: timeout + retry, shape check, quote check.

import type { DealAnalysis, DroppedRisk } from "./analysis-types";
import { AnalyzeError, MESSAGES, withTimeoutAndRetry } from "./ai/errors";
import { ANALYSIS_GEMINI_SCHEMA, callGemini, geminiModel } from "./ai/gemini";
import { hasMockResult, MOCK_DELAY_MS, mockAnalysis } from "./ai/mock";
import { callOpenRouter, openRouterModel } from "./ai/openrouter";
import { systemPrompt, userMessage } from "./ai/prompt";
import { ANALYSIS_JSON_SCHEMA, parseModelJson, ShapeError, validateAnalysis } from "./ai/schema";
import { verifyContact, verifyRiskQuotes } from "./ai/verify";

export type { DealAnalysis, DroppedRisk, Risk, Severity } from "./analysis-types";
export { AnalyzeError, ANALYZE_TIMEOUT_MS, type AnalyzeErrorCode } from "./ai/errors";
export { verifyRiskQuotes } from "./ai/verify";

export type ProviderName = "mock" | "openrouter" | "gemini";

export function activeProvider(): { provider: ProviderName; model: string } {
  if (process.env.AI_MOCK === "true") return { provider: "mock", model: "fixtures" };
  if (process.env.AI_PROVIDER === "gemini") return { provider: "gemini", model: geminiModel() };
  return { provider: "openrouter", model: openRouterModel() };
}

async function rawAnalysis(provider: ProviderName, message: string, today: string): Promise<unknown> {
  if (provider === "mock") {
    await new Promise((r) => setTimeout(r, MOCK_DELAY_MS));
    return mockAnalysis(message, today);
  }
  const system = systemPrompt(today);
  const user = userMessage(message);
  const text = await withTimeoutAndRetry(provider, (signal) =>
    provider === "gemini"
      ? callGemini({ system, user, schema: ANALYSIS_GEMINI_SCHEMA }, signal)
      : callOpenRouter({ system, user, schemaName: "deal_analysis", schema: ANALYSIS_JSON_SCHEMA }, signal)
  );
  return parseModelJson(text);
}

export async function analyzeDeal(
  message: string,
  today: string
): Promise<{ analysis: DealAnalysis; dropped: DroppedRisk[]; provider: ProviderName; model: string }> {
  const { provider, model } = activeProvider();

  let analysis: DealAnalysis;
  try {
    analysis = validateAnalysis(await rawAnalysis(provider, message, today));
  } catch (err) {
    if (err instanceof ShapeError) {
      console.error(`[analyze] ${provider} returned the wrong shape: ${err.message}`);
      throw new AnalyzeError("failed", MESSAGES.failed);
    }
    throw err;
  }

  if (provider === "mock" && !hasMockResult(message)) analysis.practice = true;

  const checked = verifyRiskQuotes(verifyContact(analysis, message), message);
  return { ...checked, provider, model };
}
