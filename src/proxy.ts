import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Aktualisiert die Supabase-Sitzung und leitet nicht angemeldete Nutzer
 * vom geschützten Bereich /app zur Anmeldung. Die eigentliche Prüfung der
 * Rechte erfolgt serverseitig in jeder Seite/Aktion und per RLS.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const isApp = request.nextUrl.pathname.startsWith("/app");

  // Ohne konfiguriertes Backend: öffentliche Seiten normal ausliefern,
  // geschützten Bereich auf die Anmeldung mit Hinweis umleiten.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    if (!isApp) return response;
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        },
      },
    },
  );

  let user: unknown = null;
  try {
    const { data } = await supabase.auth.getClaims();
    user = data?.claims ?? null;
  } catch {
    // Backend nicht erreichbar: wie „nicht angemeldet“ behandeln, Seite nicht abstürzen lassen
    user = null;
  }

  if (!user && isApp) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
