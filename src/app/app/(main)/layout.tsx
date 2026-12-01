import { AppNav } from "@/components/app-nav";
import { requireCompany } from "@/lib/auth";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const { company } = await requireCompany();
  return (
    <>
      <AppNav companyName={company.name} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t border-border py-4 text-center text-xs text-muted-foreground">
        AngebotsPilot V1 · Pilotversion
      </footer>
    </>
  );
}
