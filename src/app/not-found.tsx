import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md flex-1 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Nicht gefunden</h1>
      <p className="mt-2 text-muted-foreground">Diese Seite gibt es nicht oder du hast keinen Zugriff.</p>
      <Link href="/app" className="mt-6 inline-block text-primary hover:underline">Zur Übersicht</Link>
    </main>
  );
}
