import Link from "next/link";
import { Alert } from "@/components/ui/misc";
import { BACKEND_MISSING_MESSAGE, isBackendConfigured } from "@/lib/env";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 items-center justify-center bg-muted/40 px-4 py-12">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-6 block text-center text-lg font-semibold">
          AngebotsPilot
        </Link>
        {!isBackendConfigured() && (
          <Alert variant="warning" className="mb-4">
            {BACKEND_MISSING_MESSAGE}
          </Alert>
        )}
        {children}
      </div>
    </main>
  );
}
