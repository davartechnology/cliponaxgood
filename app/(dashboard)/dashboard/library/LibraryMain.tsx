"use client";
"use client";
import React, { useState } from "react";
import { Video, Film, Trash2, Download, Edit, Clock } from "lucide-react";
import Link from "next/link";

export default function LibraryMain({ videos, shorts }: { videos: any[]; shorts: any[] }) {
  const [tab, setTab] = useState("videos");
  const [editingVideo, setEditingVideo] = useState(null);
  const [editingShort, setEditingShort] = useState(null);
  const [videoTitles, setVideoTitles] = useState(() => Object.fromEntries(videos.map(v => [v.id, v.title])));
  const [shortTitles, setShortTitles] = useState(() => Object.fromEntries(shorts.map(s => [s.id, s.title])));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Renommage vidéo
  const handleRenameVideo = async (id: string) => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/videos/rename", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId: id, title: videoTitles[id] }),
      });
      const data = await res.json();
      if (data.success) setSuccess("Titre sauvegardé");
      else setError("Erreur lors de la sauvegarde");
    } catch {
      setError("Erreur réseau");
    }
    setSaving(false);
    setEditingVideo(null);
  };

  // Renommage short
  const handleRenameShort = async (id: string) => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/shorts/rename", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shortId: id, title: shortTitles[id] }),
      });
      const data = await res.json();
      if (data.success) setSuccess("Titre sauvegardé");
      else setError("Erreur lors de la sauvegarde");
    } catch {
      setError("Erreur réseau");
    }
    setSaving(false);
    setEditingShort(null);
  };

  // Suppression vidéo
  const handleDeleteVideo = async (id: string) => {
    if (!window.confirm("Supprimer cette vidéo ?")) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/videos/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId: id }),
      });
      const data = await res.json();
      if (!data.success) setError("Erreur lors de la suppression");
    } catch {
      setError("Erreur réseau");
    }
    setSaving(false);
  };

  // Suppression short
  const handleDeleteShort = async (id: string) => {
    if (!window.confirm("Supprimer ce short ?")) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/shorts/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shortId: id }),
      });
      const data = await res.json();
      if (!data.success) setError("Erreur lors de la suppression");
    } catch {
      setError("Erreur réseau");
    }
    setSaving(false);
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Onglets */}
      <div className="flex gap-4 mb-4">
        <button
          className={`px-4 py-2 rounded font-semibold ${tab === "videos" ? "bg-purple-600 text-white" : "bg-gray-200 text-gray-700"}`}
          onClick={() => setTab("videos")}
        >
          Vidéos sources
        </button>
        <button
          className={`px-4 py-2 rounded font-semibold ${tab === "shorts" ? "bg-purple-600 text-white" : "bg-gray-200 text-gray-700"}`}
          onClick={() => setTab("shorts")}
        >
          Shorts générés
        </button>
      </div>
      {/* Feedback */}
      {error && <div className="text-red-600 text-sm mb-2">{error}</div>}
      {success && <div className="text-green-600 text-sm mb-2">{success}</div>}
      {/* Onglet vidéos */}
      {tab === "videos" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-12">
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
              <div className="text-gray-500 mb-2">Aucune vidéo</div>
              <Link href="/dashboard/new">
                <button className="bg-purple-600 text-white px-4 py-2 rounded font-semibold hover:bg-purple-700 transition">Créer ma première vidéo</button>
              </Link>
            </div>
          ) : (
            videos.map(video => (
              <div key={video.id} className="bg-white rounded-xl shadow p-4 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Video size={20} className="text-purple-600" />
                  {editingVideo === video.id ? (
                    <input
                      value={videoTitles[video.id]}
                      onChange={e => setVideoTitles({ ...videoTitles, [video.id]: e.target.value })}
                      onBlur={() => handleRenameVideo(video.id)}
                      onKeyDown={e => e.key === "Enter" && handleRenameVideo(video.id)}
                      className="px-2 py-1 border rounded w-full"
                      autoFocus
                    />
                  ) : (
                    <span className="font-semibold cursor-pointer" onClick={() => setEditingVideo(video.id)}>{videoTitles[video.id]}</span>
                  )}
                  <Edit size={16} className="text-gray-400 cursor-pointer" onClick={() => setEditingVideo(video.id)} />
                </div>
                <div className="flex gap-2 items-center text-xs">
                  <span className={`px-2 py-1 rounded-full font-semibold ${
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
                  <Clock size={16} className="text-gray-400" />
                  <span>{video.duration} min</span>
                  <Lightning size={16} className="text-purple-600" />
                  <span>{video.credits_used} crédits</span>
                  <Film size={16} className="text-purple-600" />
                  <span>{video.shorts_count} shorts</span>
                </div>
                <div className="flex gap-2 text-xs">
                  <span>Créé le {new Date(video.created_at).toLocaleDateString()}</span>
                  <span className={new Date(video.expires_at).getTime() - Date.now() < 2 * 24 * 60 * 60 * 1000 ? "text-red-600 font-bold" : "text-gray-500"}>
                    Expire le {new Date(video.expires_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex gap-2 mt-2">
                  <Link href={`/dashboard/library/${video.id}/shorts`}>
                    <button className="bg-purple-600 text-white px-3 py-1 rounded text-xs font-semibold">Voir les shorts</button>
                  </Link>
                  <button className="bg-red-600 text-white px-3 py-1 rounded text-xs font-semibold" onClick={() => handleDeleteVideo(video.id)}>
                    <Trash2 size={16} /> Supprimer
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
      {/* Onglet shorts */}
      {tab === "shorts" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {shorts.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-12">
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
              <div className="text-gray-500 mb-2">Aucun short généré</div>
            </div>
          ) : (
            shorts.map(short => (
              <div key={short.id} className="bg-white rounded-xl shadow p-4 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Film size={20} className="text-purple-600" />
                  {editingShort === short.id ? (
                    <input
                      value={shortTitles[short.id]}
                      onChange={e => setShortTitles({ ...shortTitles, [short.id]: e.target.value })}
                      onBlur={() => handleRenameShort(short.id)}
                      onKeyDown={e => e.key === "Enter" && handleRenameShort(short.id)}
                      className="px-2 py-1 border rounded w-full"
                      autoFocus
                    />
                  ) : (
                    <span className="font-semibold cursor-pointer" onClick={() => setEditingShort(short.id)}>{shortTitles[short.id]}</span>
                  )}
                  <Edit size={16} className="text-gray-400 cursor-pointer" onClick={() => setEditingShort(short.id)} />
                </div>
                <div className="flex gap-2 items-center text-xs">
                  <span>Durée : {short.duration} s</span>
                  <span>Créé le {new Date(short.created_at).toLocaleDateString()}</span>
                </div>
                <div className="flex gap-2 mt-2">
                  <button className="bg-purple-600 text-white px-3 py-1 rounded text-xs font-semibold flex items-center gap-1">
                    <Download size={16} /> Télécharger
                  </button>
                  <button className="bg-red-600 text-white px-3 py-1 rounded text-xs font-semibold flex items-center gap-1" onClick={() => handleDeleteShort(short.id)}>
                    <Trash2 size={16} /> Supprimer
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
