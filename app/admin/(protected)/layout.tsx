import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "@/components/admin/LogoutButton";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/admin/login");

  const { data: profile } = await supabase
    .from("admin_profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) redirect("/admin/login?error=not_admin");

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="w-56 shrink-0 border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-4 font-semibold text-teal-800">
          Admin
        </div>
        <nav className="flex flex-col gap-1 p-3 text-sm">
          <Link href="/admin/bungalows" className="rounded px-3 py-2 text-slate-700 hover:bg-slate-100">
            Bungalows
          </Link>
          <Link href="/admin/bookings" className="rounded px-3 py-2 text-slate-700 hover:bg-slate-100">
            Bookings
          </Link>
          <Link href="/" className="rounded px-3 py-2 text-slate-700 hover:bg-slate-100">
            View site
          </Link>
        </nav>
        <div className="border-t border-slate-200 p-3">
          <LogoutButton />
        </div>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
