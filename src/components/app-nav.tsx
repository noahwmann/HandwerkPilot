"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/app", label: "Übersicht", exact: true },
  { href: "/app/offers", label: "Angebote" },
  { href: "/app/customers", label: "Kunden" },
  { href: "/app/services", label: "Leistungen" },
  { href: "/app/settings", label: "Einstellungen" },
];

export function AppNav({ companyName }: { companyName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/app" className="font-semibold">AngebotsPilot</Link>
          <nav className="hidden gap-1 md:flex" aria-label="Hauptnavigation">
            {links.map((l) => {
              const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn("rounded-md px-3 py-1.5 text-sm", active ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground")}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="hidden items-center gap-3 md:flex">
          <span className="max-w-48 truncate text-sm text-muted-foreground">{companyName}</span>
          <form action="/auth/signout" method="post">
            <button className="text-sm text-muted-foreground hover:text-foreground">Abmelden</button>
          </form>
        </div>
        <button
          className="rounded-md border border-border px-3 py-1.5 text-sm md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((o) => !o)}
        >
          Menü
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" className="border-t border-border px-4 py-2 md:hidden" aria-label="Hauptnavigation mobil">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-md px-2 py-2 text-sm">
              {l.label}
            </Link>
          ))}
          <form action="/auth/signout" method="post">
            <button className="block w-full px-2 py-2 text-left text-sm text-muted-foreground">Abmelden</button>
          </form>
        </nav>
      )}
    </header>
  );
}
