"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";

type User = {
  id: string;
  email: string;
  plan: string;
  credits_remaining: number;
  videos_count: number;
  shorts_count: number;
  created_at: string;
};

export default function AdminUsersClient({ initialUsers }: { initialUsers: User[] }) {
  const router = useRouter();
  const [emailSearch, setEmailSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [addCreditsUserId, setAddCreditsUserId] = useState<string | null>(null);
  const [addCreditsValue, setAddCreditsValue] = useState("");
  const [addCreditsLoading, setAddCreditsLoading] = useState(false);
  const [changePlanUserId, setChangePlanUserId] = useState<string | null>(null);
  const [changePlanValue, setChangePlanValue] = useState("starter");
  const [changePlanLoading, setChangePlanLoading] = useState(false);
  const [suspendUserId, setSuspendUserId] = useState<string | null>(null);
  const [suspendLoading, setSuspendLoading] = useState(false);
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    return initialUsers.filter((u) => {
      if (emailSearch && !u.email.toLowerCase().includes(emailSearch.toLowerCase())) return false;
      if (planFilter !== "all" && u.plan !== planFilter) return false;
      if (statusFilter === "active" && u.videos_count === 0 && u.shorts_count === 0) return false;
      if (statusFilter === "inactive" && (u.videos_count > 0 || u.shorts_count > 0)) return false;
      return true;
    });
  }, [initialUsers, emailSearch, planFilter, statusFilter]);

  const handleAddCredits = async () => {
    if (!addCreditsUserId || !addCreditsValue) return;
    const credits = parseInt(addCreditsValue, 10);
    if (isNaN(credits) || credits <= 0) {
      setError("Nombre de crédits invalide");
      return;
    }
    setError("");
    setAddCreditsLoading(true);
    try {
      const res = await fetch("/api/admin/add-credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: addCreditsUserId, credits }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur");
      setAddCreditsUserId(null);
      setAddCreditsValue("");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setAddCreditsLoading(false);
    }
  };

  const handleChangePlan = async () => {
    if (!changePlanUserId) return;
    setError("");
    setChangePlanLoading(true);
    try {
      const res = await fetch("/api/admin/change-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: changePlanUserId, plan: changePlanValue }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur");
      setChangePlanUserId(null);
      setChangePlanValue("starter");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setChangePlanLoading(false);
    }
  };

  const handleSuspend = async () => {
    if (!suspendUserId) return;
    setError("");
    setSuspendLoading(true);
    try {
      const res = await fetch("/api/admin/suspend-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: suspendUserId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur");
      setSuspendUserId(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSuspendLoading(false);
    }
  };

  const planLabel = (p: string) => (p === "starter" ? "Starter" : p === "pro" ? "Pro" : "Business");
  const planClass = (p: string) =>
    p === "starter" ? "bg-gray-500 text-white" : p === "pro" ? "bg-purple-600 text-white" : "bg-amber-500 text-black";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Utilisateurs</h1>

      <div className="flex flex-wrap gap-4 items-center">
        <input
          type="text"
          placeholder="Recherche par email"
          value={emailSearch}
          onChange={(e) => setEmailSearch(e.target.value)}
          className="px-3 py-2 rounded bg-gray-800 border border-gray-600 text-white placeholder-gray-400 w-64"
        />
        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className="px-3 py-2 rounded bg-gray-800 border border-gray-600 text-white"
        >
          <option value="all">Tous les plans</option>
          <option value="starter">Starter</option>
          <option value="pro">Pro</option>
          <option value="business">Business</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded bg-gray-800 border border-gray-600 text-white"
        >
          <option value="all">Tous</option>
          <option value="active">Actifs</option>
          <option value="inactive">Inactifs</option>
        </select>
      </div>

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
              <th className="p-3">Plan</th>
              <th className="p-3">Crédits</th>
              <th className="p-3">Vidéos</th>
              <th className="p-3">Shorts</th>
              <th className="p-3">Inscription</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id} className="border-b border-gray-700/50 text-gray-200">
                <td className="p-3">{u.email}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${planClass(u.plan)}`}>
                    {planLabel(u.plan)}
                  </span>
                </td>
                <td className="p-3">{u.credits_remaining}</td>
                <td className="p-3">{u.videos_count}</td>
                <td className="p-3">{u.shorts_count}</td>
                <td className="p-3">{new Date(u.created_at).toLocaleDateString()}</td>
                <td className="p-3 flex gap-2">
                  <button
                    onClick={() => { setAddCreditsUserId(u.id); setAddCreditsValue(""); }}
                    className="px-2 py-1 rounded bg-gray-600 text-white text-xs font-semibold hover:bg-gray-500"
                    title="Ajouter crédits"
                  >
                    +
                  </button>
                  <button
                    onClick={() => { setChangePlanUserId(u.id); setChangePlanValue(u.plan); }}
                    className="px-2 py-1 rounded bg-purple-600 text-white text-xs font-semibold hover:bg-purple-500"
                    title="Changer plan"
                  >
                    Plan
                  </button>
                  <button
                    onClick={() => setSuspendUserId(u.id)}
                    className="px-2 py-1 rounded bg-red-600 text-white text-xs font-semibold hover:bg-red-500"
                    title="Suspendre"
                  >
                    🚫
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {addCreditsUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 w-full max-w-sm">
            <h3 className="text-lg font-semibold text-white mb-4">Ajouter des crédits</h3>
            <input
              type="number"
              min="1"
              placeholder="Nombre de crédits"
              value={addCreditsValue}
              onChange={(e) => setAddCreditsValue(e.target.value)}
              className="w-full px-3 py-2 rounded bg-gray-700 border border-gray-600 text-white mb-4"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => { setAddCreditsUserId(null); setAddCreditsValue(""); }}
                className="px-4 py-2 rounded bg-gray-600 text-white font-medium"
              >
                Annuler
              </button>
              <button
                onClick={handleAddCredits}
                disabled={addCreditsLoading}
                className="px-4 py-2 rounded bg-red-600 text-white font-medium disabled:opacity-50"
              >
                {addCreditsLoading ? "..." : "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {changePlanUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 w-full max-w-sm">
            <h3 className="text-lg font-semibold text-white mb-4">Changer le plan</h3>
            <select
              value={changePlanValue}
              onChange={(e) => setChangePlanValue(e.target.value)}
              className="w-full px-3 py-2 rounded bg-gray-700 border border-gray-600 text-white mb-4"
            >
              <option value="starter">Starter</option>
              <option value="pro">Pro</option>
              <option value="business">Business</option>
            </select>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => { setChangePlanUserId(null); setChangePlanValue("starter"); }}
                className="px-4 py-2 rounded bg-gray-600 text-white font-medium"
              >
                Annuler
              </button>
              <button
                onClick={handleChangePlan}
                disabled={changePlanLoading}
                className="px-4 py-2 rounded bg-red-600 text-white font-medium disabled:opacity-50"
              >
                {changePlanLoading ? "..." : "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {suspendUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 w-full max-w-sm">
            <h3 className="text-lg font-semibold text-white mb-4">Suspendre ce compte ?</h3>
            <p className="text-gray-300 text-sm mb-4">L&apos;utilisateur ne pourra plus se connecter.</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setSuspendUserId(null)}
                className="px-4 py-2 rounded bg-gray-600 text-white font-medium"
              >
                Annuler
              </button>
              <button
                onClick={handleSuspend}
                disabled={suspendLoading}
                className="px-4 py-2 rounded bg-red-600 text-white font-medium disabled:opacity-50"
              >
                {suspendLoading ? "..." : "Suspendre"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
