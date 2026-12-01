import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { requireCompany } from "@/lib/auth";

export const metadata: Metadata = { title: "Kunden" };

export default async function CustomersPage({ searchParams }: PageProps<"/app/customers">) {
  const { supabase } = await requireCompany();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  let query = supabase.from("customers").select("id, name, company_name, city, email, phone").order("name").limit(200);
  if (q) {
    const pattern = `%${q.replace(/[%_\\,()]/g, " ")}%`;
    query = query.or(`name.ilike.${pattern},company_name.ilike.${pattern},city.ilike.${pattern},email.ilike.${pattern}`);
  }
  const { data: customers } = await query;

  return (
    <>
      <PageHeader title="Kunden" actions={<Link href="/app/customers/new" className={buttonVariants()}>Neuer Kunde</Link>} />
      <form className="mb-4 flex gap-2" role="search">
        <Input name="q" defaultValue={q} placeholder="Name, Firma, Ort oder E-Mail suchen" aria-label="Kunden suchen" className="max-w-md" />
        <button className={buttonVariants({ variant: "outline" })}>Suchen</button>
      </form>
      {!customers?.length ? (
        <EmptyState title={q ? "Keine Treffer" : "Noch keine Kunden"}>
          {q ? "Andere Suche versuchen." : "Lege deinen ersten Kunden an oder erstelle ihn direkt aus einer Anfrage."}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {customers.map((c) => (
            <li key={c.id}>
              <Link href={`/app/customers/${c.id}`} className="flex flex-col gap-0.5 px-4 py-3 hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between">
                <span className="font-medium">
                  {c.name}
                  {c.company_name && <span className="font-normal text-muted-foreground"> · {c.company_name}</span>}
                </span>
                <span className="text-sm text-muted-foreground">{[c.city, c.email ?? c.phone].filter(Boolean).join(" · ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
