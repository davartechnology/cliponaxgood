"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

type Props = {
  metrics: {
    totalUsers: number;
    activeThisMonth: number;
    mrrTotal: number;
    videosToday: number;
    shortsTotal: number;
    creditsConsumedTotal: number;
    pendingWithdrawalsCount: number;
    pendingWithdrawalsSum: number;
    conversionRate: string;
  };
  chartData: { date: string; mrr: number }[];
  recentSignups: { email: string | null; created_at: string }[];
  recentTransactions: { id: string; amount: number; plan: string; created_at: string; email: string }[];
};

export default function AdminDashboard({
  metrics,
  chartData,
  recentSignups,
  recentTransactions,
}: Props) {
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-white">Vue globale</h1>

      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-gray-400 text-sm">Total utilisateurs</div>
          <div className="text-2xl font-bold text-white">{metrics.totalUsers}</div>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-gray-400 text-sm">Inscriptions ce mois</div>
          <div className="text-2xl font-bold text-white">{metrics.activeThisMonth}</div>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-gray-400 text-sm">MRR total</div>
          <div className="text-2xl font-bold text-white">{metrics.mrrTotal.toFixed(2)}$</div>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-gray-400 text-sm">Vidéos aujourd&apos;hui</div>
          <div className="text-2xl font-bold text-white">{metrics.videosToday}</div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-gray-400 text-sm">Shorts générés total</div>
          <div className="text-2xl font-bold text-white">{metrics.shortsTotal}</div>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-gray-400 text-sm">Crédits consommés total</div>
          <div className="text-2xl font-bold text-white">{metrics.creditsConsumedTotal}</div>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-gray-400 text-sm">Retraits en attente</div>
          <div className="text-2xl font-bold text-white">
            {metrics.pendingWithdrawalsCount} ({metrics.pendingWithdrawalsSum.toFixed(2)}$)
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-gray-400 text-sm">Taux de conversion (free → payant)</div>
          <div className="text-2xl font-bold text-white">{metrics.conversionRate}%</div>
        </div>
      </section>

      <section className="bg-gray-800 rounded-lg p-4 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-4">MRR — 30 derniers jours</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="date" stroke="#9CA3AF" tick={{ fill: "#9CA3AF", fontSize: 12 }} />
              <YAxis stroke="#9CA3AF" tick={{ fill: "#9CA3AF", fontSize: 12 }} />
              <Tooltip
                contentStyle={{ backgroundColor: "#1F2937", border: "1px solid #374151" }}
                labelStyle={{ color: "#E5E7EB" }}
                formatter={(value: number) => [`${value.toFixed(2)}$`, "MRR"]}
              />
              <Line type="monotone" dataKey="mrr" stroke="#7C3AED" strokeWidth={2} dot={{ fill: "#7C3AED" }} name="MRR" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <h2 className="text-lg font-semibold text-white mb-4">10 dernières inscriptions</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b border-gray-700">
                  <th className="py-2">Email</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentSignups.map((u, i) => (
                  <tr key={i} className="border-b border-gray-700/50 text-gray-200">
                    <td className="py-2">{u.email || "—"}</td>
                    <td className="py-2">{new Date(u.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <h2 className="text-lg font-semibold text-white mb-4">10 dernières transactions</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b border-gray-700">
                  <th className="py-2">Email</th>
                  <th className="py-2">Plan</th>
                  <th className="py-2">Montant</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((t) => (
                  <tr key={t.id} className="border-b border-gray-700/50 text-gray-200">
                    <td className="py-2">{t.email}</td>
                    <td className="py-2 capitalize">{t.plan}</td>
                    <td className="py-2">{(Number(t.amount) / 100).toFixed(2)}$</td>
                    <td className="py-2">{new Date(t.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
