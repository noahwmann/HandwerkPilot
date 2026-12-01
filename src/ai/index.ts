import "server-only";
import type { RequestAnalyzer } from "./analyzer";
import { AnthropicAnalyzer } from "./anthropic-adapter";
import { FakeAnalyzer } from "./fake-adapter";

export function getAnalyzer(): RequestAnalyzer {
  const provider = process.env.AI_PROVIDER ?? "fake";
  if (provider === "anthropic") {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY fehlt");
    return new AnthropicAnalyzer();
  }
  return new FakeAnalyzer();
}

export const AI_LIMITS = {
  timeoutMs: Number(process.env.AI_TIMEOUT_MS ?? 30000),
  maxInputChars: Number(process.env.AI_MAX_INPUT_CHARS ?? 8000),
  perHour: Number(process.env.AI_RATE_LIMIT_PER_HOUR ?? 20),
};
