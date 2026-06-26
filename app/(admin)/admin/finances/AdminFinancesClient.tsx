"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

type Props = {
  revenueToday: number;
  revenueMonth: number;
  byPlanMonth: { starter: number; pro: number; business: number };
  chartData: { month: string; starter: number; pro: number; business: number }[];
  transactions: { id: string; email: string; plan: string; amount: number; created_at: string }[];
};

export default function AdminFinancesClient({
  revenueToday,
  revenueMonth,
  byPlanMonth,
  chartData,
  transactions,
}: Props) {
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-white">Finances</h1>

      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-gray-400 text-sm">Revenus aujourd&apos;hui</div>
          <div className="text-2xl font-bold text-white">{revenueToday.toFixed(2)}$</div>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-gray-400 text-sm">Revenus ce mois</div>
          <div className="text-2xl font-bold text-white">{revenueMonth.toFixed(2)}$</div>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-gray-400 text-sm">Starter (ce mois)</div>
          <div className="text-xl font-bold text-gray-300">{byPlanMonth.starter.toFixed(2)}$</div>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 flex flex-col gap-1">
          <div className="text-gray-400 text-sm">Pro (ce mois)</div>
          <div className="text-xl font-bold text-purple-400">{byPlanMonth.pro.toFixed(2)}$</div>
          <div className="text-gray-400 text-sm">Business (ce mois)</div>
          <div className="text-xl font-bold text-amber-400">{byPlanMonth.business.toFixed(2)}$</div>
        </div>
      </section>

      <section className="bg-gray-800 rounded-lg p-4 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-4">Revenus par plan par mois</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="month" stroke="#9CA3AF" tick={{ fill: "#9CA3AF", fontSize: 12 }} />
              <YAxis stroke="#9CA3AF" tick={{ fill: "#9CA3AF", fontSize: 12 }} />
              <Tooltip
                contentStyle={{ backgroundColor: "#1F2937", border: "1px solid #374151" }}
                formatter={(value: number) => [`${value.toFixed(2)}$`, ""]}
              />
              <Legend />
              <Bar dataKey="starter" fill="#6B7280" name="Starter" />
              <Bar dataKey="pro" fill="#7C3AED" name="Pro" />
              <Bar dataKey="business" fill="#D97706" name="Business" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="bg-gray-800 rounded-lg p-4 border border-gray-700">
        <h2 className="text-lg font-semibold text-white mb-4">Transactions</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-400 border-b border-gray-700">
                <th className="p-3">Date</th>
                <th className="p-3">Email</th>
                <th className="p-3">Plan</th>
                <th className="p-3">Montant</th>
                <th className="p-3">Statut</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id} className="border-b border-gray-700/50 text-gray-200">
                  <td className="p-3">{new Date(t.created_at).toLocaleString()}</td>
                  <td className="p-3">{t.email}</td>
                  <td className="p-3 capitalize">{t.plan}</td>
                  <td className="p-3">{t.amount.toFixed(2)}$</td>
                  <td className="p-3">
                    <span className="px-2 py-1 rounded bg-green-900/50 text-green-300 text-xs">
                      Payé
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
