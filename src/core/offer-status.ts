/**
 * Offer status rules (docs/PLAN.md, Abschnitt 3 „Angebotsstatus“).
 *
 * draft → approved → sent → accepted | rejected
 * - Every approval creates an immutable version with PDF.
 * - "Bearbeiten" moves approved/sent back to draft; old versions stay.
 * - "sent" is set manually by the user.
 * - An accepted offer can only be duplicated.
 * - "Abgelaufen" (expired) is derived from valid_until, never stored.
 */
export const OFFER_STATUSES = ["draft", "approved", "sent", "accepted", "rejected"] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];

export const STATUS_LABELS: Record<OfferStatus, string> = {
  draft: "Entwurf",
  approved: "Freigegeben",
  sent: "Versendet",
  accepted: "Angenommen",
  rejected: "Abgelehnt",
};

/** Transitions a user may trigger directly (approval has its own server flow). */
const ALLOWED: Record<OfferStatus, OfferStatus[]> = {
  draft: ["approved"],
  approved: ["sent", "draft"],
  sent: ["accepted", "rejected", "draft"],
  accepted: [],
  rejected: ["draft"],
};

export function canTransition(from: OfferStatus, to: OfferStatus): boolean {
  return ALLOWED[from].includes(to);
}

export function assertTransition(from: OfferStatus, to: OfferStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Statuswechsel von „${STATUS_LABELS[from]}“ zu „${STATUS_LABELS[to]}“ ist nicht erlaubt`);
  }
}

export function isEditable(status: OfferStatus): boolean {
  return status === "draft";
}

/** valid_until is an ISO date (YYYY-MM-DD); today is compared in the same format. */
export function isExpired(status: OfferStatus, validUntil: string | null, today: string): boolean {
  if (!validUntil) return false;
  if (status === "accepted" || status === "rejected") return false;
  return validUntil < today;
}

export function formatOfferNumber(n: number): string {
  return `AN-${n.toString().padStart(4, "0")}`;
}
