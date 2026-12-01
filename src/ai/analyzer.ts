import type { Analysis } from "./schema";

export interface AnalyzerResult {
  analysis: Analysis;
  model: string;
  usage: { input_tokens: number; output_tokens: number } | null;
}

/** Eigene Schnittstelle, damit Anbieter austauschbar und Tests ohne Netz möglich sind. */
export interface RequestAnalyzer {
  readonly name: string;
  analyze(text: string, options: { signal: AbortSignal }): Promise<AnalyzerResult>;
}

export class AnalyzerError extends Error {
  constructor(
    message: string,
    readonly kind: "invalid_output" | "timeout" | "refused" | "provider",
  ) {
    super(message);
  }
}
