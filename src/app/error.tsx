"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md flex-1 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Etwas ist schiefgelaufen</h1>
      <p className="mt-2 text-muted-foreground">Bitte versuche es erneut. Deine gespeicherten Daten sind nicht betroffen.</p>
      <button onClick={reset} className="mt-6 rounded-md border border-border px-4 py-2 text-sm hover:bg-muted">Erneut versuchen</button>
    </main>
  );
}
