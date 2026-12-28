import Link from "next/link";
import { SignOut } from "@/components/admin/SignOut";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Logo } from "@/components/ui/Logo";
import { requireAdmin } from "@/lib/admin/guard";

export default async function SignedInLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <header className="admin-bar shell">
        <Link href="/admin" className="flex items-center gap-3 font-medium">
          <Logo className="size-7" /> Articles
        </Link>
        <div className="flex items-center gap-1">
          <Link href="/blog" className="btn btn-quiet btn-sm">
            View blog
          </Link>
          <ThemeToggle />
          <SignOut />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="shell pb-24 outline-none">
        {children}
      </main>
    </>
  );
}
