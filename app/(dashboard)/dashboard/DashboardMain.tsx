 "use client";
 "use client";
import React from "react";
import Link from "next/link";
import { Zap, BadgeCheck, Video, Film } from "lucide-react";

export default function DashboardMain({
  firstName,
  stats,
  plan,
}: {
  firstName: string;
  stats: any;
  plan: string | null | undefined;
}) {
  const planLower = (plan || "").toLowerCase();
  const planCredits =
    planLower === "starter" ? 120 :
    planLower === "pro" ? 500 :
    planLower === "business" ? 2000 : 0;
  const planLabel =
    planLower === "starter" ? "Starter" :
    planLower === "pro" ? "Pro" :
    planLower === "business" ? "Business" : "Aucun plan";

  return (
    <div className="flex flex-col gap-8">
      {/* Bannière */}
      <section className="rounded-xl bg-gradient-to-r from-purple-100 to-purple-200 p-8 flex flex-col items-center text-center">
        <div className="text-2xl md:text-3xl font-bold text-purple-700 mb-2">Bonjour {firstName} 👋</div>
        <div className="text-lg text-gray-700 mb-6">Prêt à transformer vos vidéos en shorts viraux ?</div>
        <Link href="/dashboard/new">
          <button className="bg-purple-600 text-white text-lg font-semibold px-6 py-3 rounded shadow hover:bg-purple-700 transition flex items-center gap-2">
            <span>➕ Nouvelle vidéo</span>
          </button>
        </Link>
      </section>

      {/* Section 2 — Cartes stats */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Crédits restants */}
        <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center">
          <div className="flex items-center gap-2 text-purple-600 text-3xl font-bold">
            <Zap size={28} />
            {stats.credits}
          </div>
          <div className="w-full mt-2 mb-1 h-2 bg-gray-200 rounded">
            <div
              className="h-2 rounded bg-purple-600 transition-all"
              style={{
                width: planCredits
                  ? `${Math.min(100, (stats.credits / planCredits) * 100)}%`
                  : "0%",
              }}
            />
          </div>
          <div className="text-xs text-gray-500 mb-2">
            {planCredits ? `sur ${planCredits} crédits` : "Crédits"}
          </div>
          {planCredits && stats.credits < planCredits * 0.2 && (
            <Link href="/pricing">
              <button className="bg-purple-600 text-white px-3 py-1 rounded text-sm font-semibold mt-2">Acheter plus</button>
            </Link>
          )}
        </div>
        {/* Plan actuel */}
        <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center">
          <div
            className={`px-3 py-1 rounded-full text-sm font-semibold ${
              planLower === "starter"
                ? "bg-gray-300 text-gray-700"
                : planLower === "pro"
                ? "bg-purple-600 text-white"
                : planLower === "business"
                ? "bg-yellow-400 text-yellow-900"
                : "bg-gray-200 text-gray-700"
            }`}
          >
            {planLabel}
          </div>
          <Link href="/pricing">
            <button className="bg-purple-600 text-white px-3 py-1 rounded text-sm font-semibold mt-2">Upgrader</button>
          </Link>
        </div>
        {/* Vidéos traitées */}
        <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center">
          <Video size={28} className="text-purple-600 mb-2" />
          <div className="text-2xl font-bold text-purple-600">{stats.videos}</div>
          <div className="text-xs text-gray-500">Vidéos traitées</div>
        </div>
        {/* Shorts générés */}
        <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center">
          <Film size={28} className="text-purple-600 mb-2" />
          <div className="text-2xl font-bold text-purple-600">{stats.shorts}</div>
          <div className="text-xs text-gray-500">Shorts générés</div>
        </div>
      </section>

      {/* Section 3 — Dernières vidéos */}
      <section className="bg-white rounded-xl shadow p-6">
        <div className="text-lg font-semibold mb-4">Activité récente</div>
        {stats.recentVideos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <svg
              width="120"
              height="120"
              viewBox="0 0 120 120"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="mb-4"
            >
              <circle cx="60" cy="60" r="50" fill="#F3F4F6" />
              <path d="M40 60 L60 40 L80 60 L70 60 L70 80 L50 80 L50 60 Z" fill="#7C3AED" opacity="0.3" />
              <circle cx="60" cy="55" r="8" fill="#7C3AED" opacity="0.5" />
            </svg>
            <div className="text-gray-500 mb-2">Aucune vidéo pour l'instant</div>
            <Link href="/dashboard/new">
              <button className="bg-purple-600 text-white px-4 py-2 rounded font-semibold hover:bg-purple-700 transition">Créer ma première vidéo</button>
            </Link>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                <th>Titre</th>
                <th>Statut</th>
                <th>Shorts</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {stats.recentVideos.map((video: any) => (
                <tr key={video.id} className="border-b last:border-none">
                  <td className="py-2 font-semibold">{video.title}</td>
                  <td>
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      video.status === "pending"
                        ? "bg-gray-300 text-gray-700"
                        : video.status === "downloading" || video.status === "transcribing" || video.status === "analyzing"
                        ? "bg-blue-200 text-blue-700"
                        : video.status === "generating"
                        ? "bg-purple-200 text-purple-700 animate-pulse"
                        : video.status === "done"
                        ? "bg-green-200 text-green-700"
                        : video.status === "error"
                        ? "bg-red-200 text-red-700"
                        : "bg-gray-200 text-gray-700"
                    }`}>{
                      video.status === "pending"
                        ? "En attente"
                        : video.status === "downloading"
                        ? "Téléchargement"
                        : video.status === "transcribing"
                        ? "Transcription"
                        : video.status === "analyzing"
                        ? "Analyse IA"
                        : video.status === "generating"
                        ? "Génération"
                        : video.status === "done"
                        ? "Terminé"
                        : video.status === "error"
                        ? "Erreur"
                        : "-"
                    }</span>
                  </td>
                  <td>{video.shorts_count}</td>
                  <td>{new Date(video.created_at).toLocaleDateString()}</td>
                  <td>
                    <Link href="/dashboard/library">
                      <button className="bg-purple-600 text-white px-3 py-1 rounded text-xs font-semibold">Voir</button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
