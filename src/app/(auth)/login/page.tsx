import type { Metadata } from "next";
import { LoginForm } from "../auth-forms";

export const metadata: Metadata = { title: "Anmelden" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/app";
  const notice = sp.confirmed === "1" ? "E-Mail bestätigt. Du kannst dich jetzt anmelden." : undefined;
  return <LoginForm next={next} notice={notice} />;
}
