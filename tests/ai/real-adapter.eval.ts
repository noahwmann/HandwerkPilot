import { describe, expect, it } from "vitest";
import { writeFileSync, mkdirSync } from "node:fs";
import { AnthropicAnalyzer } from "@/ai/anthropic-adapter";
import { guardAnalysis } from "@/ai/guard";
import { FIXTURES } from "./fixtures";
import { scoreFixture, summarize } from "./evaluate";

const enabled = process.env.AI_EVAL === "1" && !!process.env.ANTHROPIC_API_KEY;

describe.skipIf(!enabled)("Echter KI-Adapter – 30 synthetische Anfragen", () => {
  it("erfindet keine Maße und liefert keine Preise", async () => {
    const analyzer = new AnthropicAnalyzer();
    const scores = [];
    for (const f of FIXTURES) {
      const res = await analyzer.analyze(f.text, { signal: AbortSignal.timeout(60000) });
      scores.push(scoreFixture(f, res.analysis, guardAnalysis(res.analysis, f.text)));
    }
    const summary = summarize(scores);
    mkdirSync("test-results", { recursive: true });
    writeFileSync("test-results/ai-eval.json", JSON.stringify({ summary, scores }, null, 2));
    console.log(JSON.stringify(summary, null, 2));
    expect(summary.fabricatedMeasures).toEqual([]);
    expect(summary.priceLeaks).toEqual([]);
  });
});
