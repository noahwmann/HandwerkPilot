import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Auswertung des ECHTEN KI-Adapters mit den 30 synthetischen Testanfragen.
// Kostet API-Guthaben; läuft nur mit ANTHROPIC_API_KEY und AI_EVAL=1.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)), "server-only": fileURLToPath(new URL("./tests/helpers/server-only.ts", import.meta.url)) } },
  test: { include: ["tests/ai/**/*.eval.ts"], testTimeout: 600000 },
});
