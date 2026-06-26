"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

const MAX_UPLOAD_SIZE = 2 * 1024 * 1024 * 1024; // 2GB
const CREDIT_PER_MIN = 6;

export default function NewVideoPage() {
  const router = useRouter();
  const [tab, setTab] = useState("youtube");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");
  const [videoInfo, setVideoInfo] = useState<any>(null);
  const [sliderValue, setSliderValue] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [progress, setProgress] = useState<any>(null);
  const [jobId, setJobId] = useState("");
  const [credits, setCredits] = useState(120); // TODO: fetch user credits
  const [launchLoading, setLaunchLoading] = useState(false);
  const [progressStatus, setProgressStatus] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Poll job status
  if (jobId && !progress?.status?.done) {
    setTimeout(async () => {
      const res = await fetch(`/api/videos/job-status?jobId=${jobId}`);
      const data = await res.json();
      setProgress(data);
      setProgressStatus(data.message || "");
      if (data.status === "done") {
        router.push("/dashboard/library");
      }
    }, 2000);
  }

  // Onglet YouTube
  const handleAnalyze = async () => {
    setAnalyzing(true);
    setAnalyzeError("");
    try {
      const res = await fetch("/api/videos/analyze-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: youtubeUrl })
      });
      const data = await res.json();
      if (data.error) {
        setAnalyzeError(data.error);
        if (data.error.includes("YouTube bloqué")) {
          setTab("upload");
        }
      } else {
        setVideoInfo(data);
        setSliderValue(Math.min(20, Math.ceil(data.duration_seconds / 60)));
      }
    } catch (e) {
      setAnalyzeError("Erreur serveur");
    }
    setAnalyzing(false);
  };

  // Onglet Upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.size <= MAX_UPLOAD_SIZE) {
      setUploadFile(file);
      setAnalyzeError("");
      setVideoInfo({
        title: file.name,
        duration_seconds: 0,
        thumbnail: "",
      });
      setSliderValue(1);
    } else {
      setAnalyzeError("Fichier trop volumineux (max 2GB)");
    }
  };

  // Lancer conversion
  const handleLaunch = async () => {
    setLaunchLoading(true);
    try {
      const res = await fetch("/api/videos/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: tab === "youtube" ? youtubeUrl : "upload", // TODO: gérer upload
          source_type: tab,
          minutes_to_analyze: sliderValue,
          title: videoInfo.title,
          duration_seconds: videoInfo.duration_seconds
        })
      });
      const data = await res.json();
      if (data.error) {
        setAnalyzeError(data.error);
      } else {
        setJobId(data.job_id);
        setProgressStatus("Téléchargement...");
      }
    } catch (e) {
      setAnalyzeError("Erreur serveur");
    }
    setLaunchLoading(false);
    setShowModal(false);
  };

  // UI
  if (jobId) {
    // Progression
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <div className="w-full max-w-md bg-white rounded-xl shadow p-8 flex flex-col items-center">
          <div className="w-full mb-6">
            <div className="h-4 bg-violet-200 rounded-full overflow-hidden">
              <div className="h-4 bg-violet-600 animate-pulse rounded-full" style={{ width: `${progress?.progress || 10}%` }} />
            </div>
          </div>
          <div className="text-lg font-semibold mb-2">{progressStatus}</div>
          <div className="text-2xl font-bold mb-4">{progress?.status === "done" ? "✅ Terminé !" : "Conversion en cours..."}</div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col items-center bg-gray-50 py-12">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow p-8">
        <h1 className="text-3xl font-bold text-violet-700 mb-6">Nouvelle vidéo</h1>
        {/* Onglets */}
        <div className="flex gap-4 mb-8">
          <button
            className={`px-4 py-2 rounded font-semibold ${tab === "youtube" ? "bg-violet-600 text-white" : "bg-gray-200 text-gray-700"}`}
            onClick={() => setTab("youtube")}
          >🔗 Lien YouTube</button>
          <button
            className={`px-4 py-2 rounded font-semibold ${tab === "upload" ? "bg-violet-600 text-white" : "bg-gray-200 text-gray-700"}`}
            onClick={() => setTab("upload")}
          >📁 Upload fichier</button>
        </div>
        {/* Onglet YouTube */}
        {tab === "youtube" && (
          <div className="mb-8">
            <input
              type="text"
              value={youtubeUrl}
              onChange={e => setYoutubeUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              className="w-full border border-violet-300 rounded px-4 py-2 mb-2 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <button
              className="bg-violet-600 text-white px-6 py-2 rounded font-semibold hover:bg-violet-700 transition w-full"
              onClick={handleAnalyze}
              disabled={analyzing || !youtubeUrl}
            >{analyzing ? "Récupération des infos..." : "Analyser"}</button>
            {analyzeError && (
              <div className="mt-2 text-red-600 text-sm">{analyzeError}</div>
            )}
          </div>
        )}
        {/* Onglet Upload */}
        {tab === "upload" && (
          <div className="mb-8">
            <div
              className="border-2 border-dashed border-violet-400 rounded p-6 flex flex-col items-center justify-center cursor-pointer bg-gray-50"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".mp4,.mov,.avi,.webm"
                className="hidden"
                onChange={handleFileChange}
              />
              <span className="text-violet-700 font-semibold mb-2">Glissez-déposez ou cliquez pour uploader</span>
              {uploadFile && (
                <div className="mt-2 text-gray-700 text-sm">{uploadFile.name} ({(uploadFile.size / 1024 / 1024).toFixed(1)} MB)</div>
              )}
            </div>
            {analyzeError && (
              <div className="mt-2 text-red-600 text-sm">{analyzeError}</div>
            )}
          </div>
        )}
        {/* Info vidéo */}
        {videoInfo && (
          <div className="mb-8 bg-violet-50 rounded-xl p-4 flex items-center gap-4">
            {videoInfo.thumbnail && (
              <img src={videoInfo.thumbnail} alt="miniature" className="w-24 h-24 rounded-xl object-cover" />
            )}
            <div>
              <div className="text-lg font-bold text-violet-700">{videoInfo.title}</div>
              <div className="text-sm text-gray-700">Durée : {Math.ceil(videoInfo.duration_seconds / 60)} min</div>
            </div>
          </div>
        )}
        {/* Curseur interactif */}
        {videoInfo && (
          <div className="mb-8">
            <div className="font-semibold mb-2">Combien de minutes analyser ?</div>
            <input
              type="range"
              min={1}
              max={Math.ceil(videoInfo.duration_seconds / 60) || 1}
              value={sliderValue}
              onChange={e => setSliderValue(Number(e.target.value))}
              className="w-full accent-violet-600"
            />
            <div className="mt-2 flex gap-4 items-center">
              <span className="text-violet-700 font-bold">{sliderValue} minutes sélectionnées</span>
              <span>= {sliderValue * CREDIT_PER_MIN} crédits</span>
              <span>Génère environ {Math.ceil(sliderValue / 2)} shorts</span>
            </div>
            {sliderValue * CREDIT_PER_MIN > credits && (
              <div className="mt-2 text-red-600 text-sm">
                Crédits insuffisants. Il vous faut {sliderValue * CREDIT_PER_MIN} crédits.
                <button
                  className="ml-2 underline text-violet-700"
                  onClick={() => router.push("/pricing")}
                >Upgrader</button>
              </div>
            )}
          </div>
        )}
        {/* Fenêtre confirmation */}
        {videoInfo && (
          <button
            className="bg-violet-600 text-white px-6 py-2 rounded font-semibold hover:bg-violet-700 transition w-full mb-4"
            onClick={() => setShowModal(true)}
            disabled={launchLoading || sliderValue * CREDIT_PER_MIN > credits}
          >{launchLoading ? "Chargement..." : "Lancer la conversion"}</button>
        )}
        {showModal && videoInfo && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-8 shadow-xl w-full max-w-md">
              <div className="text-xl font-bold mb-4">Confirmation</div>
              <div className="mb-2">Votre vidéo fait {Math.ceil(videoInfo.duration_seconds / 60)} minutes</div>
              <div className="mb-2">Vous analysez {sliderValue} minutes</div>
              <div className="mb-2">Coût : {sliderValue * CREDIT_PER_MIN} crédits</div>
              <div className="mb-2">Vous générerez environ {Math.ceil(sliderValue / 2)} shorts</div>
              <div className="flex gap-4 mt-6">
                <button
                  className="bg-violet-600 text-white px-4 py-2 rounded font-semibold hover:bg-violet-700 transition"
                  onClick={handleLaunch}
                  disabled={launchLoading}
                >{launchLoading ? "Chargement..." : "Confirmer et lancer"}</button>
                <button
                  className="bg-gray-300 text-gray-700 px-4 py-2 rounded font-semibold hover:bg-gray-400 transition"
                  onClick={() => setShowModal(false)}
                >Annuler</button>
                {sliderValue > 20 && (
                  <button
                    className="bg-violet-200 text-violet-700 px-4 py-2 rounded font-semibold hover:bg-violet-300 transition"
                    onClick={() => setSliderValue(20)}
                  >Raccourcir à 20 min</button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
