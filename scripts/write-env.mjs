// Schreibt .env.local aus `supabase status` (nur lokale Entwicklungswerte).
import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const out = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const env = Object.fromEntries(
  out.split("\n").filter((l) => l.includes("=")).map((l) => {
    const i = l.indexOf("=");
    return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
  }),
);
const keep = existsSync(".env.local")
  ? readFileSync(".env.local", "utf8").split("\n").filter((l) => /^(AI_|ANTHROPIC_)/.test(l))
  : [];
const lines = [
  `NEXT_PUBLIC_SUPABASE_URL=${env.API_URL}`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${env.PUBLISHABLE_KEY}`,
  `SUPABASE_SECRET_KEY=${env.SECRET_KEY}`,
  `DATABASE_URL=${env.DB_URL}`,
  `MAILPIT_URL=${env.MAILPIT_URL ?? "http://127.0.0.1:54324"}`,
  `NEXT_PUBLIC_SITE_URL=http://localhost:3000`,
  ...(keep.length ? keep : ["AI_PROVIDER=fake"]),
];
writeFileSync(".env.local", lines.join("\n") + "\n");
console.log(".env.local geschrieben");
