 import React from "react";
 import Link from "next/link";
 import { createSupabaseServerClient } from "../../lib/supabase-server";
 import { cookies } from "next/headers";

 export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
   const supabase = await createSupabaseServerClient();
   const { data: { user } } = await supabase.auth.getUser();
   let profile: { plan?: string; credits_remaining?: number } | null = null;
   if (user) {
     const { data } = await supabase
       .from("profiles")
       .select("plan, credits_remaining")
       .eq("id", user.id)
       .single();
     profile = data;
   }

   const planLabel =
     profile?.plan === "starter" ? "Starter" :
     profile?.plan === "pro" ? "Pro" :
     profile?.plan === "business" ? "Business" :
     profile?.plan || "";
   const planBadge: Record<string, string> = {
     Starter: "bg-gray-300 text-gray-700",
     Pro: "bg-purple-600 text-white",
     Business: "bg-yellow-400 text-yellow-900",
   };

   return (
     <div className="min-h-screen bg-gray-100 flex flex-col">
       {/* Header */}
      <header className="w-full bg-white shadow flex items-center px-4 py-3 justify-between">
         <div className="flex items-center gap-4">
           <span className="text-2xl font-bold text-purple-600">CLIPONAX</span>
         </div>
        {/* Navigation centrale */}
        <nav className="hidden md:flex gap-6 mx-auto">
          <Link href="/dashboard" className="font-semibold text-gray-700 hover:text-purple-600">Dashboard</Link>
          <Link href="/dashboard/new" className="font-semibold text-gray-700 hover:text-purple-600">Nouvelle vidéo</Link>
          <Link href="/dashboard/library" className="font-semibold text-gray-700 hover:text-purple-600">Bibliothèque</Link>
          <Link href="/dashboard/billing" className="font-semibold text-gray-700 hover:text-purple-600">Facturation</Link>
          <Link href="/dashboard/referral" className="font-semibold text-gray-700 hover:text-purple-600">💰 Parrainage</Link>
        </nav>
         {/* Droite */}
         <div className="flex items-center gap-4">
           <span className={`px-3 py-1 rounded-full text-sm font-semibold ${planBadge[planLabel] || "bg-gray-200 text-gray-700"}`}>{planLabel || "—"}</span>
           <span className="text-sm font-semibold bg-purple-100 text-purple-600 px-3 py-1 rounded-full flex items-center gap-1">⚡ {profile?.credits_remaining ?? 0} crédits</span>
           <form action="/api/auth/logout" method="POST">
             <button className="bg-purple-600 text-white px-4 py-2 rounded font-semibold hover:bg-purple-700 transition">Déconnexion</button>
           </form>
         </div>
         {/* Sidebar mobile */}
         <div className="md:hidden flex items-center">
           {/* Menu hamburger (à compléter avec composant client) */}
         </div>
       </header>
       {/* Mobile nav (à compléter avec composant client) */}
      <div className="md:hidden w-full bg-white shadow flex justify-center py-2">
        <nav className="flex gap-4">
          <Link href="/dashboard" className="font-semibold text-gray-700 hover:text-purple-600">Dashboard</Link>
          <Link href="/dashboard/new" className="font-semibold text-gray-700 hover:text-purple-600">Nouvelle vidéo</Link>
          <Link href="/dashboard/library" className="font-semibold text-gray-700 hover:text-purple-600">Bibliothèque</Link>
          <Link href="/dashboard/billing" className="font-semibold text-gray-700 hover:text-purple-600">Facturation</Link>
          <Link href="/dashboard/referral" className="font-semibold text-gray-700 hover:text-purple-600">💰 Parrainage</Link>
        </nav>
      </div>
       {/* Contenu */}
       <main className="flex-1 w-full max-w-7xl mx-auto p-4">
         {children}
       </main>
     </div>
   );
 }
