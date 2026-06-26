"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Video = {
  id: string;
  user_id: string;
  email: string;
  title: string;
  status: string;
  duration_seconds: number | null;
  credits_used: number | null;
  shorts_count: number;
  created_at: string;
};

export default function AdminVideosClient({ videos }: { videos: Video[] }) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const statusLabel: Record<string, string> = {
    pending: "En attente",
    downloading: "Téléchargement",
    transcribing: "Transcription",
    analyzing: "Analyse",
    generating: "Génération",
    done: "Terminé",
    error: "Erreur",
  };
  const statusClass: Record<string, string> = {
    pending: "bg-gray-500",
    downloading: "bg-blue-500 animate-pulse",
    transcribing: "bg-blue-500 animate-pulse",
    analyzing: "bg-blue-500 animate-pulse",
    generating: "bg-purple-500 animate-pulse",
    done: "bg-green-500",
    error: "bg-red-500",
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer cette vidéo ?")) return;
    setError("");
    setDeletingId(id);
    try {
      const res = await fetch("/api/admin/videos/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ video_id: id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setDeletingId(null);
    }
  };

  const formatDuration = (s: number | null) =>
    s != null ? `${Math.floor(s / 60)} min` : "—";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Vidéos</h1>
      {error && (
        <div className="bg-red-900/50 border border-red-600 text-red-200 px-4 py-2 rounded text-sm">
          {error}
        </div>
      )}
      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-400 border-b border-gray-700">
              <th className="p-3">Email</th>
              <th className="p-3">Titre</th>
              <th className="p-3">Statut</th>
              <th className="p-3">Durée</th>
              <th className="p-3">Crédits</th>
              <th className="p-3">Shorts</th>
              <th className="p-3">Date</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {videos.map((v) => (
              <tr key={v.id} className="border-b border-gray-700/50 text-gray-200">
                <td className="p-3">{v.email}</td>
                <td className="p-3 font-medium">{v.title}</td>
                <td className="p-3">
                  <span
                    className={`px-2 py-1 rounded text-xs font-semibold ${
                      statusClass[v.status] || "bg-gray-500"
                    }`}
                  >
                    {statusLabel[v.status] || v.status}
                  </span>
                </td>
                <td className="p-3">{formatDuration(v.duration_seconds)}</td>
                <td className="p-3">{v.credits_used ?? "—"}</td>
                <td className="p-3">{v.shorts_count}</td>
                <td className="p-3">{new Date(v.created_at).toLocaleString()}</td>
                <td className="p-3">
                  {v.status === "error" && (
                    <button
                      onClick={() => handleDelete(v.id)}
                      disabled={deletingId === v.id}
                      className="px-2 py-1 rounded bg-red-600 text-white text-xs font-semibold hover:bg-red-500 disabled:opacity-50"
                    >
                      {deletingId === v.id ? "..." : "Supprimer"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
