import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { Logo } from "@/components/ui/Logo";
import { adminConfigured, SESSION_COOKIE, verifySession } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (verifySession((await cookies()).get(SESSION_COOKIE)?.value)) redirect("/admin");
  return (
    <main id="main" className="admin-login">
      <Link href="/" aria-label="Back to the website">
        <Logo className="size-9" />
      </Link>
      <h1 className="mt-10 text-title">Sign in to edit articles</h1>
      {adminConfigured() ? (
        <LoginForm />
      ) : (
        <p className="mt-4 text-fg-2">
          The admin area is off. Set <code>ADMIN_PASSWORD</code> in the environment and restart the site to turn it on.
        </p>
      )}
    </main>
  );
}
