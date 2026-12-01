import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AnalyzerError, type AnalyzerResult, type RequestAnalyzer } from "./analyzer";
import { SYSTEM_PROMPT, userPrompt } from "./prompts/analyze-request";
import { analysisSchema } from "./schema";

/**
 * Echter Adapter (Claude). Die KI erhält keine Werkzeuge und keinen
 * Datenbankzugriff; die Antwort ist per Structured Output an das strikte
 * Schema gebunden und wird zusätzlich serverseitig geprüft (guard.ts).
 */
export class AnthropicAnalyzer implements RequestAnalyzer {
  readonly name = "anthropic";
  private client: Anthropic;

  constructor(private model = process.env.AI_MODEL || "claude-opus-5-5") {
    this.client = new Anthropic({ maxRetries: 1 });
  }

  async analyze(text: string, { signal }: { signal: AbortSignal }): Promise<AnalyzerResult> {
    let response;
    try {
      response = await this.client.beta.messages.parse(
        {
          model: this.model,
          max_tokens: 8000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: userPrompt(text) }],
          output_config: { effort: "low", format: betaZodOutputFormat(analysisSchema) },
          // Bei einer Ablehnung durch Sicherheitsfilter übernimmt ein Ersatzmodell
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
        },
        { signal },
      );
    } catch (e) {
      if (signal.aborted) throw new AnalyzerError("Zeitlimit überschritten", "timeout");
      if (e instanceof Anthropic.APIError) throw new AnalyzerError(`KI-Anbieter: ${e.status ?? ""} ${e.message}`, "provider");
      throw new AnalyzerError((e as Error).message, "invalid_output");
    }
    if (response.stop_reason === "refusal") throw new AnalyzerError("Die KI hat die Anfrage abgelehnt", "refused");
    if (response.stop_reason === "max_tokens" || !response.parsed_output) {
      throw new AnalyzerError("Ungültige oder unvollständige KI-Antwort", "invalid_output");
    }
    return {
      analysis: response.parsed_output,
      model: response.model,
      usage: { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens },
    };
  }
}
