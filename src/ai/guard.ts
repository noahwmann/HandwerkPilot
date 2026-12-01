import { parseDecimal } from "@/core/decimal";
import { requiredQuestions, type TaskKey } from "@/trades/painting";
import type { Analysis } from "./schema";

/**
 * Serverseitige Prüfung der KI-Ausgabe:
 * - Jeder Beleg muss im Anfragetext vorkommen (Leerraum und Groß-/Kleinschreibung egal).
 * - Jede Maßzahl muss in ihrem Beleg vorkommen und eine gültige Zahl > 0 sein.
 * - Angaben ohne gültigen Beleg werden verworfen und als verworfen gemeldet.
 * - Pflichtfragen kommen aus dem Malermodul, auch wenn die KI sie übersieht.
 * Das ersetzt die Prüfung durch den Nutzer nicht.
 */

export interface ReviewMeasure {
  value: string; // kanonische Dezimalzahl
  evidence: string;
}

export interface ReviewModel {
  customer: { name: string | null; email: string | null; phone: string | null; address: string | null };
  rooms: Array<{
    name: string;
    evidence: string;
    length: ReviewMeasure | null;
    width: ReviewMeasure | null;
    height: ReviewMeasure | null;
    floorArea: ReviewMeasure | null;
  }>;
  tasks: Array<{ taskKey: TaskKey; description: string; roomNames: string[]; evidence: string }>;
  notes: Array<{ text: string; evidence: string }>;
  missingInfo: string[];
  questions: Array<{ priority: 1 | 2 | 3; text: string }>;
  rejected: string[];
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[„“”"']/g, '"').replace(/\s+/g, " ").trim();
}

export function evidenceInText(evidence: string, text: string): boolean {
  const e = normalize(evidence);
  return e.length >= 2 && normalize(text).includes(e);
}

function numberInEvidence(value: string, evidence: string): boolean {
  const v = parseDecimal(value);
  if (!v) return false;
  const nums = evidence.match(/\d+(?:[.,]\d+)?/g) ?? [];
  return nums.some((n) => parseDecimal(n)?.equals(v));
}

const PRIORITY = { high: 1, medium: 2, low: 3 } as const;

export function guardAnalysis(analysis: Analysis, text: string): ReviewModel {
  const rejected: string[] = [];

  const ev = <T extends { value: string; evidence: string } | null>(item: T, label: string): string | null => {
    if (!item) return null;
    if (!evidenceInText(item.evidence, text) || !evidenceInText(item.value, text)) {
      rejected.push(`${label}: „${item.value}“ (Beleg nicht im Text gefunden)`);
      return null;
    }
    return item.value.trim();
  };

  const measure = (m: { value: string; evidence: string } | null, label: string): ReviewMeasure | null => {
    if (!m) return null;
    const d = parseDecimal(m.value);
    if (!d || !d.greaterThan(0)) {
      rejected.push(`${label}: „${m.value}“ ist keine gültige Zahl`);
      return null;
    }
    if (!evidenceInText(m.evidence, text) || !numberInEvidence(m.value, m.evidence)) {
      rejected.push(`${label}: ${m.value} (Beleg nicht im Text gefunden)`);
      return null;
    }
    return { value: d.toFixed(), evidence: m.evidence };
  };

  const rooms: ReviewModel["rooms"] = [];
  for (const r of analysis.rooms) {
    if (!evidenceInText(r.evidence, text)) {
      rejected.push(`Raum „${r.name}“ (Beleg nicht im Text gefunden)`);
      continue;
    }
    rooms.push({
      name: r.name.trim().slice(0, 100) || "Raum",
      evidence: r.evidence,
      length: measure(r.length, `${r.name} Länge`),
      width: measure(r.width, `${r.name} Breite`),
      height: measure(r.height, `${r.name} Höhe`),
      floorArea: measure(r.floor_area_m2, `${r.name} Grundfläche`),
    });
  }
  const roomNames = new Set(rooms.map((r) => r.name.toLowerCase()));

  const tasks: ReviewModel["tasks"] = [];
  for (const t of analysis.tasks) {
    if (!evidenceInText(t.evidence, text)) {
      rejected.push(`Arbeit „${t.description}“ (Beleg nicht im Text gefunden)`);
      continue;
    }
    tasks.push({
      taskKey: t.task_key,
      description: t.description.slice(0, 500),
      roomNames: t.room_names.filter((n) => roomNames.has(n.toLowerCase())),
      evidence: t.evidence,
    });
  }

  const notes = analysis.notes.filter((n) => {
    const ok = evidenceInText(n.evidence, text);
    if (!ok) rejected.push(`Angabe „${n.text}“ (Beleg nicht im Text gefunden)`);
    return ok;
  });

  // Pflichtfragen aus dem Malermodul + Rückfragen der KI, nach Priorität, ohne Dubletten
  const required = requiredQuestions({
    rooms: rooms.map((r) => ({ name: r.name, length: r.length?.value ?? null, width: r.width?.value ?? null, height: r.height?.value ?? null })),
    taskKeys: tasks.map((t) => t.taskKey),
    hasColorInfo: analysis.color_mentioned && notes.length > 0,
  });
  const questions: ReviewModel["questions"] = [...required];
  for (const q of analysis.questions) {
    const text = q.text.trim().slice(0, 500);
    if (text && !questions.some((x) => normalize(x.text) === normalize(text))) questions.push({ priority: PRIORITY[q.priority], text });
  }
  questions.sort((a, b) => a.priority - b.priority);

  return {
    customer: {
      name: ev(analysis.customer.name, "Name"),
      email: ev(analysis.customer.email, "E-Mail"),
      phone: ev(analysis.customer.phone, "Telefon"),
      address: ev(analysis.customer.address, "Adresse"),
    },
    rooms,
    tasks,
    notes,
    missingInfo: analysis.missing_info.slice(0, 20),
    questions,
    rejected,
  };
}
