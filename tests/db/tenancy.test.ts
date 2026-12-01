import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, anon, createTenant, deleteTenant, type TestTenant } from "../helpers/supabase";

// Abnahme M1: Betrieb B kann Daten und Dateien von A weder lesen noch ändern,
// auch nicht mit bekannter ID.

let A: TestTenant;
let B: TestTenant;
let customerA: string;
let serviceA: string;
let offerA: string;
let roomA: string;
let itemA: string;

beforeAll(async () => {
  A = await createTenant("a");
  B = await createTenant("b");

  const c = await A.client.from("customers").insert({ name: "Erika Muster (Demo)" }).select("id").single();
  if (c.error) throw c.error;
  customerA = c.data.id;

  const s = await A.client
    .from("services")
    .insert({ name: "Wand streichen", unit: "m2", net_price_cents: 850, tax_rate: 19, task_key: "wall_paint" })
    .select("id")
    .single();
  if (s.error) throw s.error;
  serviceA = s.data.id;

  const o = await A.client.from("offers").insert({ customer_id: customerA, title: "Demo" }).select("id").single();
  if (o.error) throw o.error;
  offerA = o.data.id;

  const r = await A.client
    .from("rooms")
    .insert({ offer_id: offerA, name: "Wohnzimmer", length: 7, length_source: "measured", width: 5, width_source: "measured", height: 2.5, height_source: "measured" })
    .select("id")
    .single();
  if (r.error) throw r.error;
  roomA = r.data.id;

  const i = await A.client
    .from("offer_items")
    .insert({ offer_id: offerA, service_id: serviceA, room_id: roomA, area_kind: "wall", description: "Wand", quantity: 60, unit: "m2", unit_price_cents: 850, tax_rate: 19, quantity_source: "calculated" })
    .select("id")
    .single();
  if (i.error) throw i.error;
  itemA = i.data.id;
});

afterAll(async () => {
  if (A) await deleteTenant(A);
  if (B) await deleteTenant(B);
});

const tables = ["companies", "company_settings", "customers", "services", "offers", "rooms", "openings", "offer_items", "offer_versions", "ai_requests"] as const;

describe("Mandantentrennung", () => {
  it("B sieht in keiner Tabelle Daten von A", async () => {
    for (const t of tables) {
      const col = t === "companies" ? "id" : "company_id";
      const { data, error } = await B.client.from(t).select("*").eq(col, A.companyId);
      expect(error, t).toBeNull();
      expect(data, t).toEqual([]);
    }
  });

  it("B kann Datensätze von A mit bekannter ID nicht lesen", async () => {
    for (const [t, id] of [["customers", customerA], ["services", serviceA], ["offers", offerA], ["rooms", roomA], ["offer_items", itemA]] as const) {
      const { data } = await B.client.from(t).select("id").eq("id", id);
      expect(data, t).toEqual([]);
    }
  });

  it("B kann Datensätze von A nicht ändern oder löschen", async () => {
    const upd = await B.client.from("customers").update({ name: "gehackt" }).eq("id", customerA).select();
    expect(upd.data ?? []).toEqual([]);
    const del = await B.client.from("offers").delete().eq("id", offerA).select();
    expect(del.data ?? []).toEqual([]);
    const comp = await B.client.from("companies").update({ name: "gehackt" }).eq("id", A.companyId).select();
    expect(comp.data ?? []).toEqual([]);
    const still = await A.client.from("customers").select("name").eq("id", customerA).single();
    expect(still.data?.name).toBe("Erika Muster (Demo)");
  });

  it("B kann keine Daten in den Betrieb von A schreiben", async () => {
    const res = await B.client.from("customers").insert({ name: "x", company_id: A.companyId });
    expect(res.error).not.toBeNull();
  });

  it("B kann nicht auf das Angebot von A verweisen (zusammengesetzte Fremdschlüssel)", async () => {
    // Raum in Bs eigenem Betrieb, der auf As Angebot zeigt
    const room = await B.client.from("rooms").insert({ offer_id: offerA, name: "x" });
    expect(room.error).not.toBeNull();
    // Angebot in B mit Kunde von A
    const offer = await B.client.from("offers").insert({ customer_id: customerA });
    expect(offer.error).not.toBeNull();
    // Position in B mit Leistung von A
    const ownOffer = await B.client.from("offers").insert({ title: "B" }).select("id").single();
    expect(ownOffer.error).toBeNull();
    const item = await B.client.from("offer_items").insert({ offer_id: ownOffer.data!.id, service_id: serviceA, description: "x", unit: "m2" });
    expect(item.error).not.toBeNull();
  });

  it("B kann das Angebot von A nicht freigeben", async () => {
    const { data: offer } = await A.client.from("offers").select("updated_at").eq("id", offerA).single();
    const res = await B.client.rpc("approve_offer", { p_offer_id: offerA, p_expected_updated_at: offer!.updated_at, p_snapshot: {} });
    expect(res.error?.message).toMatch(/nicht gefunden/);
  });

  it("anonyme Nutzer sehen keine Betriebsdaten", async () => {
    const client = anon();
    for (const t of tables) {
      const { data } = await client.from(t).select("*");
      expect(data ?? [], t).toEqual([]);
    }
  });

  it("company_id kommt aus der Sitzung, nicht vom Client", async () => {
    const res = await A.client.from("customers").insert({ name: "Max Demo" }).select("company_id").single();
    expect(res.data?.company_id).toBe(A.companyId);
  });

  it("Angebotsnummer und Status „approved“ sind nicht direkt setzbar", async () => {
    const num = await A.client.from("offers").update({ offer_number: 99 } as never).eq("id", offerA);
    expect(num.error).not.toBeNull();
    const st = await A.client.from("offers").update({ status: "approved" }).eq("id", offerA);
    expect(st.error).not.toBeNull();
    const nxt = await A.client.from("company_settings").update({ next_offer_number: 99 } as never).eq("company_id", A.companyId);
    expect(nxt.error).not.toBeNull();
  });

  it("ein Konto kann nur einen Betrieb anlegen", async () => {
    const res = await A.client.rpc("create_company", { p_name: "Zweiter" });
    expect(res.error).not.toBeNull();
  });
});

describe("Dateien", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  it("B kann Logo und PDFs von A weder lesen noch überschreiben", async () => {
    const path = `${A.companyId}/logo.png`;
    const up = await A.client.storage.from("logos").upload(path, png, { contentType: "image/png" });
    expect(up.error).toBeNull();

    const read = await B.client.storage.from("logos").download(path);
    expect(read.error).not.toBeNull();
    const signed = await B.client.storage.from("logos").createSignedUrl(path, 60);
    expect(signed.error).not.toBeNull();
    const over = await B.client.storage.from("logos").upload(path, png, { contentType: "image/png", upsert: true });
    expect(over.error).not.toBeNull();
    const intoA = await B.client.storage.from("offer-pdfs").upload(`${A.companyId}/x.pdf`, new Uint8Array([37, 80, 68, 70]), { contentType: "application/pdf" });
    expect(intoA.error).not.toBeNull();

    const own = await A.client.storage.from("logos").download(path);
    expect(own.error).toBeNull();
  });

  it("Logos akzeptieren nur Bilder", async () => {
    const res = await A.client.storage.from("logos").upload(`${A.companyId}/evil.html`, new TextEncoder().encode("<script>"), { contentType: "text/html" });
    expect(res.error).not.toBeNull();
  });

  it("anonyme Nutzer können keine Dateien lesen", async () => {
    const res = await anon().storage.from("logos").download(`${A.companyId}/logo.png`);
    expect(res.error).not.toBeNull();
  });
});

describe("Pilot-Anmeldung", () => {
  it("anonym anlegbar, aber nicht lesbar", async () => {
    const client = anon();
    const ins = await client.from("pilot_signups").insert({ name: "Demo", email: "demo@example.test" });
    expect(ins.error).toBeNull();
    const sel = await client.from("pilot_signups").select("*");
    expect(sel.data ?? []).toEqual([]);
    await admin().from("pilot_signups").delete().eq("email", "demo@example.test");
  });
});
