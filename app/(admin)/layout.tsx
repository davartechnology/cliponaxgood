import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "../../lib/supabase-server";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();

  if (!profile?.is_admin) {
    redirect("/dashboard");
  }

  const nav = [
    { href: "/admin", label: "📊 Vue globale" },
    { href: "/admin/users", label: "👥 Utilisateurs" },
    { href: "/admin/videos", label: "🎬 Vidéos" },
    { href: "/admin/finances", label: "💰 Finances" },
    { href: "/admin/withdrawals", label: "💸 Retraits" },
  ];

  return (
    <div className="min-h-screen bg-gray-900 flex">
      <aside className="w-56 bg-gray-800 border-r border-gray-700 flex-shrink-0">
        <nav className="p-4 flex flex-col gap-1">
          {nav.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="px-3 py-2 rounded text-gray-200 hover:bg-gray-700 hover:text-white font-medium text-sm"
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex-1 flex flex-col">
        <header className="h-14 bg-gray-800 border-b border-gray-700 flex items-center px-6 gap-4 flex-shrink-0">
          <span className="text-xl font-bold text-red-500">CLIPONAX ADMIN</span>
          <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-600 text-white">
            ADMIN
          </span>
        </header>
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
