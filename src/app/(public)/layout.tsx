import Link from "next/link";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="font-semibold">AngebotsPilot</Link>
          <nav className="flex gap-4 text-sm">
            <Link href="/login" className="hover:underline">Anmelden</Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border py-6 text-center text-sm text-muted-foreground">
        <Link href="/impressum" className="hover:underline">Impressum</Link> ·{" "}
        <Link href="/datenschutz" className="hover:underline">Datenschutz</Link>
      </footer>
    </>
  );
}
