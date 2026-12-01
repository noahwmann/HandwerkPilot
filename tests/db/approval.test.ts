import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, createTenant, deleteTenant, type TestTenant } from "../helpers/supabase";

let A: TestTenant;
let customerId: string;

async function completeOffer(t: TestTenant): Promise<string> {
  const o = await t.client.from("offers").insert({ customer_id: customerId, title: "Demo" }).select("id").single();
  if (o.error) throw o.error;
  const i = await t.client.from("offer_items").insert({
    offer_id: o.data.id, description: "Wand", quantity: 40, unit: "m2", unit_price_cents: 850, tax_rate: 19,
    quantity_source: "manual", confirmed_at: new Date().toISOString(),
  });
  if (i.error) throw i.error;
  return o.data.id;
}

async function approve(t: TestTenant, offerId: string) {
  const { data } = await t.client.from("offers").select("updated_at").eq("id", offerId).single();
  return t.client.rpc("approve_offer", { p_offer_id: offerId, p_expected_updated_at: data!.updated_at, p_snapshot: { test: true } });
}

beforeAll(async () => {
  A = await createTenant("approval");
  const c = await A.client.from("customers").insert({ name: "Demo Kunde" }).select("id").single();
  customerId = c.data!.id;
});

afterAll(async () => {
  if (A) await deleteTenant(A);
});

describe("Freigabe", () => {
  it("sperrt Freigabe bei offener Position", async () => {
    const o = await A.client.from("offers").insert({ customer_id: customerId }).select("id").single();
    await A.client.from("offer_items").insert({ offer_id: o.data!.id, description: "x", quantity: 1, unit: "stk", unit_price_cents: null, tax_rate: 19, confirmed_at: new Date().toISOString() });
    const res = await approve(A, o.data!.id);
    expect(res.error?.message).toMatch(/offene/);
  });

  it("sperrt Freigabe bei unbestätigtem Schätzwert", async () => {
    const o = await A.client.from("offers").insert({ customer_id: customerId }).select("id").single();
    const r = await A.client.from("rooms").insert({
      offer_id: o.data!.id, name: "Raum", length: 7, length_source: "measured", width: 5, width_source: "measured",
      height: 2.5, height_source: "estimated",
    }).select("id").single();
    await A.client.from("offer_items").insert({
      offer_id: o.data!.id, room_id: r.data!.id, area_kind: "wall", quantity_source: "calculated", description: "Wand",
      quantity: 60, unit: "m2", unit_price_cents: 850, tax_rate: 19, confirmed_at: new Date().toISOString(),
    });
    const res = await approve(A, o.data!.id);
    expect(res.error?.message).toMatch(/Geschätzte/);
    await A.client.from("rooms").update({ height_estimate_confirmed: true }).eq("id", r.data!.id);
    const ok = await approve(A, o.data!.id);
    expect(ok.error).toBeNull();
  });

  it("erzeugt Version, Nummer und verhindert doppelte Freigabe", async () => {
    const id = await completeOffer(A);
    const { data: before } = await A.client.from("offers").select("updated_at").eq("id", id).single();
    const first = await A.client.rpc("approve_offer", { p_offer_id: id, p_expected_updated_at: before!.updated_at, p_snapshot: {} });
    expect(first.error).toBeNull();
    const second = await A.client.rpc("approve_offer", { p_offer_id: id, p_expected_updated_at: before!.updated_at, p_snapshot: {} });
    expect(second.error).not.toBeNull();
    const { data: versions } = await A.client.from("offer_versions").select("*").eq("offer_id", id);
    expect(versions).toHaveLength(1);
    expect(versions![0].snapshot.offer_number).toBe(first.data![0].offer_number);
  });

  it("lehnt veralteten Bearbeitungsstand ab", async () => {
    const id = await completeOffer(A);
    const { data: before } = await A.client.from("offers").select("updated_at").eq("id", id).single();
    await A.client.from("offers").update({ title: "geändert" }).eq("id", id);
    const res = await A.client.rpc("approve_offer", { p_offer_id: id, p_expected_updated_at: before!.updated_at, p_snapshot: {} });
    expect(res.error?.message).toMatch(/inzwischen geändert/);
  });

  it("vergibt Nummern lückenlos, auch bei parallelen Freigaben", async () => {
    const ids = await Promise.all(Array.from({ length: 6 }, () => completeOffer(A)));
    const results = await Promise.all(ids.map((id) => approve(A, id)));
    for (const r of results) expect(r.error).toBeNull();
    const { data: offers } = await A.client.from("offers").select("offer_number").not("offer_number", "is", null).order("offer_number");
    const numbers = offers!.map((o) => o.offer_number as number);
    expect(numbers).toEqual(Array.from({ length: numbers.length }, (_, i) => i + 1));
  });

  it("Versionen sind unveränderlich; PDF-Pfad nur einmal setzbar", async () => {
    const id = await completeOffer(A);
    const res = await approve(A, id);
    const versionId = res.data![0].version_id;
    const upd = await admin().from("offer_versions").update({ snapshot: { manipuliert: true } }).eq("id", versionId);
    expect(upd.error?.message).toMatch(/unveränderlich/);
    const del = await admin().from("offer_versions").delete().eq("id", versionId);
    expect(del.error?.message).toMatch(/nicht gelöscht/);
    const userUpd = await A.client.from("offer_versions").update({ pdf_path: "x" }).eq("id", versionId).select();
    expect(userUpd.error ?? userUpd.data?.length === 0).toBeTruthy();
    const wrongPath = await A.client.rpc("set_version_pdf", { p_version_id: versionId, p_path: "fremd/x.pdf" });
    expect(wrongPath.error).not.toBeNull();
    const ok = await A.client.rpc("set_version_pdf", { p_version_id: versionId, p_path: `${A.companyId}/${id}/v1.pdf` });
    expect(ok.error).toBeNull();
    const again = await A.client.rpc("set_version_pdf", { p_version_id: versionId, p_path: `${A.companyId}/${id}/v1b.pdf` });
    expect(again.error).not.toBeNull();
  });

  it("freigegebenes Angebot ist gesperrt; Bearbeiten führt zurück zum Entwurf, alte Version bleibt", async () => {
    const id = await completeOffer(A);
    await approve(A, id);
    const edit = await A.client.from("offers").update({ title: "neu" }).eq("id", id);
    expect(edit.error).not.toBeNull();
    const item = await A.client.from("offer_items").insert({ offer_id: id, description: "x", unit: "stk" });
    expect(item.error).not.toBeNull();

    const back = await A.client.from("offers").update({ status: "draft" }).eq("id", id);
    expect(back.error).toBeNull();
    await A.client.from("offer_items").update({ unit_price_cents: 900 }).eq("offer_id", id);
    const again = await approve(A, id);
    expect(again.error).toBeNull();
    expect(again.data![0].version_number).toBe(2);
    const { data: versions } = await A.client.from("offer_versions").select("version_number, snapshot").eq("offer_id", id).order("version_number");
    expect(versions!.map((v) => v.version_number)).toEqual([1, 2]);
    // Nummer bleibt bei erneuter Freigabe gleich
    expect(versions![0].snapshot.offer_number).toBe(versions![1].snapshot.offer_number);
  });

  it("verbietet unzulässige Statuswechsel", async () => {
    const id = await completeOffer(A);
    expect((await A.client.from("offers").update({ status: "sent" }).eq("id", id)).error).not.toBeNull();
    expect((await A.client.from("offers").update({ status: "accepted" }).eq("id", id)).error).not.toBeNull();
    await approve(A, id);
    expect((await A.client.from("offers").update({ status: "accepted" }).eq("id", id)).error).not.toBeNull();
    expect((await A.client.from("offers").update({ status: "sent" }).eq("id", id)).error).toBeNull();
    expect((await A.client.from("offers").update({ status: "accepted" }).eq("id", id)).error).toBeNull();
    // angenommen: nur duplizieren
    expect((await A.client.from("offers").update({ status: "draft" }).eq("id", id)).error).not.toBeNull();
    expect((await A.client.from("offers").delete().eq("id", id)).error).not.toBeNull();
  });

  it("Version bleibt nach Änderungen an Katalog, Kunde und Angebot unverändert", async () => {
    const svc = await A.client.from("services").insert({ name: "Wand", unit: "m2", net_price_cents: 850, tax_rate: 19 }).select("id").single();
    const o = await A.client.from("offers").insert({ customer_id: customerId, title: "Original" }).select("id").single();
    await A.client.from("offer_items").insert({ offer_id: o.data!.id, service_id: svc.data!.id, description: "Wand", quantity: 60, unit: "m2", unit_price_cents: 850, tax_rate: 19, confirmed_at: new Date().toISOString() });
    const snapshot = { customer: { name: "Demo Kunde" }, lines: [{ unit_price_cents: 850 }] };
    const { data: before } = await A.client.from("offers").select("updated_at").eq("id", o.data!.id).single();
    const res = await A.client.rpc("approve_offer", { p_offer_id: o.data!.id, p_expected_updated_at: before!.updated_at, p_snapshot: snapshot });
    const versionId = res.data![0].version_id;
    const { data: v1 } = await A.client.from("offer_versions").select("snapshot, pdf_path").eq("id", versionId).single();

    await A.client.from("services").update({ net_price_cents: 999 }).eq("id", svc.data!.id);
    await A.client.from("customers").update({ name: "Umbenannt" }).eq("id", customerId);
    await A.client.from("offers").update({ status: "draft" }).eq("id", o.data!.id);
    await A.client.from("offers").update({ title: "Geändert" }).eq("id", o.data!.id);
    await A.client.from("offer_items").update({ unit_price_cents: 1234 }).eq("offer_id", o.data!.id);

    const { data: v1After } = await A.client.from("offer_versions").select("snapshot, pdf_path").eq("id", versionId).single();
    expect(v1After).toEqual(v1);
    const { data: item } = await A.client.from("offer_items").select("unit_price_cents").eq("offer_id", o.data!.id).single();
    expect(item!.unit_price_cents).toBe(1234);
    await A.client.from("customers").update({ name: "Demo Kunde" }).eq("id", customerId);
  });

  it("Kunde mit Angeboten kann nicht gelöscht werden", async () => {
    const res = await A.client.from("customers").delete().eq("id", customerId);
    expect(res.error).not.toBeNull();
  });
});

describe("Kontolöschung", () => {
  it("löscht Betrieb samt Versionen vollständig", async () => {
    const t = await createTenant("delete");
    const c = await t.client.from("customers").insert({ name: "Demo" }).select("id").single();
    const o = await t.client.from("offers").insert({ customer_id: c.data!.id }).select("id").single();
    await t.client.from("offer_items").insert({ offer_id: o.data!.id, description: "x", quantity: 1, unit: "stk", unit_price_cents: 100, tax_rate: 19, confirmed_at: new Date().toISOString() });
    await approve(t, o.data!.id);
    const del = await admin().from("companies").delete().eq("id", t.companyId);
    expect(del.error).toBeNull();
    const { count } = await admin().from("offer_versions").select("*", { count: "exact", head: true }).eq("company_id", t.companyId);
    expect(count).toBe(0);
    await admin().auth.admin.deleteUser(t.userId);
  });
});
