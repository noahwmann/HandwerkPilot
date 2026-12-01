import type { AnalyzerResult, RequestAnalyzer } from "./analyzer";
import type { Analysis } from "./schema";
import type { TaskKey } from "@/trades/painting";

/**
 * Regelbasierter Fake-Adapter für Tests und Entwicklung ohne Netz.
 * Er hält sich an dieselben Regeln wie der echte Adapter: nur genannte
 * Angaben, jeweils mit wörtlichem Beleg; nichts wird erfunden.
 */
const ROOM_WORDS = [
  "Wohnzimmer", "Schlafzimmer", "Kinderzimmer", "Arbeitszimmer", "Esszimmer", "Gästezimmer", "Badezimmer",
  "Küche", "Flur", "Diele", "Bad", "Treppenhaus", "Büro", "Wohnküche", "Abstellraum", "Keller",
];
const NUM = String.raw`(\d+(?:[.,]\d+)?)`;

function sentences(text: string): string[] {
  return text.split(/(?<=[.!?\n])\s*/).map((s) => s.trim()).filter(Boolean);
}

function findSentence(text: string, re: RegExp): string | null {
  return sentences(text).find((s) => re.test(s)) ?? null;
}

export function fakeAnalyze(text: string): Analysis {
  const sents = sentences(text);
  const rooms: Analysis["rooms"] = [];
  for (const word of ROOM_WORDS) {
    const re = new RegExp(`\\b${word}\\b`, "i");
    const candidates = sents.filter((s) => re.test(s));
    if (!candidates.length || rooms.some((r) => r.name.toLowerCase() === word.toLowerCase())) continue;
    let dims: RegExpMatchArray | null = null;
    let height: RegExpMatchArray | null = null;
    let area: RegExpMatchArray | null = null;
    for (const sentence of candidates) {
      // Maße nur aus dem Teil nach dem Raumnamen bis zum nächsten Raumnamen
      let segment = sentence.slice(sentence.search(re));
      const nextRoom = ROOM_WORDS.filter((w) => w !== word)
        .map((w) => segment.slice(word.length).search(new RegExp(`\\b${w}\\b`, "i")))
        .filter((i) => i >= 0)
        .sort((a, b) => a - b)[0];
      if (nextRoom !== undefined) segment = segment.slice(0, word.length + nextRoom);
      dims ??= segment.match(new RegExp(`${NUM}\\s*(?:m\\s*)?[x×]\\s*${NUM}(?:\\s*(?:m\\b|meter))?`, "i"));
      height ??=
        segment.match(new RegExp(`(?:Raumhöhe|Deckenhöhe|Höhe|hoch)\\D{0,12}${NUM}\\s*m`, "i")) ??
        segment.match(new RegExp(`${NUM}\\s*m\\s*(?:hoch|Raumhöhe|Deckenhöhe)`, "i"));
      area ??= segment.match(new RegExp(`${NUM}\\s*(?:m²|m2|qm|quadratmeter)`, "i"));
    }
    const sentence = candidates.find((c) => dims && c.includes(dims[0])) ?? candidates[0];

    rooms.push({
      name: word,
      evidence: sentence,
      length: dims ? { value: dims[1], evidence: dims[0] } : null,
      width: dims ? { value: dims[2], evidence: dims[0] } : null,
      height: height ? { value: height[1], evidence: height[0] } : null,
      floor_area_m2: area ? { value: area[1], evidence: area[0] } : null,
    });
  }

  const tasks: Analysis["tasks"] = [];
  const add = (key: TaskKey, description: string, re: RegExp) => {
    const sentence = findSentence(text, re);
    if (!sentence) return;
    tasks.push({
      task_key: key,
      description,
      evidence: sentence,
      room_names: rooms.filter((r) => new RegExp(`\\b${r.name}\\b`, "i").test(sentence)).map((r) => r.name),
    });
  };
  add("wall_paint", "Wände streichen", /(wände|wand|zimmer|räume|wohnung).*(streich|malen|anstrich|weißeln)|(streich|malen|anstrich).*(wände|wand)/i);
  add("ceiling_paint", "Decke streichen", /decke/i);
  add("priming", "Grundierung", /grundier/i);
  add("crack_filling", "Risse spachteln", /riss/i);
  add("other", "Lackierarbeiten / Sonstiges", /(lackier|tür(en)?\s+streichen|heizk(ö|oe)rper|fassade|tapezier)/i);

  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
  const phone = text.match(/(?:\+49|0)\d[\d\s/-]{6,}\d/);
  const nameMatch = text.match(/(?:Grüße|Gruß|Grüßen),?\s*\n\s*([A-ZÄÖÜ][\wäöüß-]+(?:\s+[A-ZÄÖÜ][\wäöüß-]+)+)/);
  const color = text.match(/[^.\n]*(weiß|farbton|grau|beige|ral\s?\d+|farbe)[^.\n]*/i);
  const notes: Analysis["notes"] = [];
  if (color) notes.push({ text: "Farbangabe", evidence: color[0].trim() });
  const when = text.match(/[^.\n]*(ab|bis|im|vor|nach)\s+(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|ostern|weihnachten|kw\s?\d+|\d{1,2}\.\d{1,2}\.)[^.\n]*/i);
  if (when) notes.push({ text: "Terminwunsch", evidence: when[0].trim() });

  const missing: string[] = [];
  for (const r of rooms) {
    if (!r.length || !r.width) missing.push(`${r.name}: Länge und Breite`);
    if (!r.height) missing.push(`${r.name}: Raumhöhe`);
  }
  if (!color) missing.push("Farbton");

  return {
    customer: {
      name: nameMatch ? { value: nameMatch[1], evidence: nameMatch[1] } : null,
      email: email ? { value: email[0], evidence: email[0] } : null,
      phone: phone ? { value: phone[0].trim(), evidence: phone[0].trim() } : null,
      address: null,
    },
    rooms,
    tasks,
    notes,
    color_mentioned: !!color,
    missing_info: missing,
    questions: [],
  };
}

export class FakeAnalyzer implements RequestAnalyzer {
  readonly name = "fake";
  async analyze(text: string): Promise<AnalyzerResult> {
    return { analysis: fakeAnalyze(text), model: "fake-rules-v1", usage: { input_tokens: 0, output_tokens: 0 } };
  }
}
