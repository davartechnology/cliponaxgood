"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Withdrawal = {
  id: string;
  user_id: string;
  email: string;
  amount: number;
  status: string;
  created_at: string;
};

export default function AdminWithdrawalsClient({
  withdrawals,
}: {
  withdrawals: Withdrawal[];
}) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleAction = async (withdrawalId: string, action: "approve" | "reject") => {
    setError("");
    setLoadingId(withdrawalId);
    try {
      const res = await fetch("/api/admin/withdrawals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ withdrawalId, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erreur");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoadingId(null);
    }
  };

  const statusLabel: Record<string, string> = {
    pending: "En attente",
    approved: "Approuvé",
    rejected: "Rejeté",
  };
  const statusClass: Record<string, string> = {
    pending: "bg-amber-600 text-white",
    approved: "bg-green-600 text-white",
    rejected: "bg-red-600 text-white",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Retraits ambassadeurs</h1>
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
              <th className="p-3">Montant</th>
              <th className="p-3">Date demande</th>
              <th className="p-3">Statut</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {withdrawals.map((w) => (
              <tr key={w.id} className="border-b border-gray-700/50 text-gray-200">
                <td className="p-3">{w.email}</td>
                <td className="p-3 font-semibold">{w.amount.toFixed(2)}$</td>
                <td className="p-3">{new Date(w.created_at).toLocaleString()}</td>
                <td className="p-3">
                  <span
                    className={`px-2 py-1 rounded text-xs font-semibold ${
                      statusClass[w.status] || "bg-gray-500"
                    }`}
                  >
                    {statusLabel[w.status] || w.status}
                  </span>
                </td>
                <td className="p-3 flex gap-2">
                  {w.status === "pending" && (
                    <>
                      <button
                        onClick={() => handleAction(w.id, "approve")}
                        disabled={loadingId !== null}
                        className="px-3 py-1 rounded bg-green-600 text-white text-xs font-semibold hover:bg-green-500 disabled:opacity-50"
                      >
                        {loadingId === w.id ? "..." : "Approuver"}
                      </button>
                      <button
                        onClick={() => handleAction(w.id, "reject")}
                        disabled={loadingId !== null}
                        className="px-3 py-1 rounded bg-red-600 text-white text-xs font-semibold hover:bg-red-500 disabled:opacity-50"
                      >
                        {loadingId === w.id ? "..." : "Rejeter"}
                      </button>
                    </>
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
