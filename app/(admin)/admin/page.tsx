import { createSupabaseServerClient } from "../../../lib/supabase-server";
import AdminDashboard from "./AdminDashboard";

export default async function AdminPage() {
  const supabase = await createSupabaseServerClient();

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [
    { count: totalUsers },
    { data: profilesThisMonth },
    { data: transactions },
    { count: videosToday },
    { count: shortsTotal },
    { data: allProfilesForCredits },
    { data: pendingWithdrawals },
    { data: recentSignups },
    { data: recentTransactions },
    { data: mrrData },
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id").gte("created_at", startOfMonth),
    supabase.from("transactions").select("amount, plan, created_at").gte("created_at", startOfMonth),
    supabase.from("videos").select("id", { count: "exact", head: true }).gte("created_at", startOfToday),
    supabase.from("shorts").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("plan, credits_remaining"),
    supabase.from("withdrawals").select("id, amount").eq("status", "pending"),
    supabase.from("profiles").select("email, created_at").order("created_at", { ascending: false }).limit(10),
    supabase.from("transactions").select("id, user_id, amount, plan, created_at").order("created_at", { ascending: false }).limit(10),
    supabase.from("transactions").select("amount, created_at").gte("created_at", thirtyDaysAgo.toISOString()),
  ]);

  const mrrTotal = (transactions || []).reduce((s, t) => s + Number(t.amount || 0), 0) / 100;
  const activeThisMonth = profilesThisMonth?.length ?? 0;
  const creditsRemainingTotal = (allProfilesForCredits || []).reduce((s, p) => s + Number(p.credits_remaining ?? 0), 0);
  const planCredits: Record<string, number> = { starter: 120, pro: 500, business: 2000 };
  const creditsConsumedTotal = (allProfilesForCredits || []).reduce((s, p) => {
    const max = planCredits[p.plan as keyof typeof planCredits] ?? 120;
    return s + Math.max(0, max - Number(p.credits_remaining ?? 0));
  }, 0);
  const pendingWithdrawalsCount = pendingWithdrawals?.length ?? 0;
  const pendingWithdrawalsSum = (pendingWithdrawals || []).reduce((s, w) => s + Number(w.amount || 0), 0);
  const payingCount = (allProfilesForCredits || []).filter((p) => p.plan === "pro" || p.plan === "business").length;
  const conversionRate = (totalUsers ?? 0) > 0 ? ((payingCount / (totalUsers ?? 1)) * 100).toFixed(1) : "0";

  const byDay: Record<string, number> = {};
  for (let d = 0; d < 30; d++) {
    const date = new Date(thirtyDaysAgo);
    date.setDate(date.getDate() + d);
    const key = date.toISOString().slice(0, 10);
    byDay[key] = 0;
  }
  (mrrData || []).forEach((t) => {
    const key = new Date(t.created_at).toISOString().slice(0, 10);
    if (byDay[key] !== undefined) byDay[key] += Number(t.amount || 0) / 100;
  });
  const chartData = Object.entries(byDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ date, mrr: value }));

  const metrics = {
    totalUsers: totalUsers ?? 0,
    activeThisMonth,
    mrrTotal,
    videosToday: videosToday ?? 0,
    shortsTotal: shortsTotal ?? 0,
    creditsConsumedTotal,
    pendingWithdrawalsCount,
    pendingWithdrawalsSum,
    conversionRate,
  };

  const emails = await (async () => {
    const ids = [...new Set((recentTransactions || []).map((t) => t.user_id))];
    if (ids.length === 0) return {};
    const { data } = await supabase.from("profiles").select("id, email").in("id", ids);
    const map: Record<string, string> = {};
    (data || []).forEach((p) => { map[p.id] = p.email || ""; });
    return map;
  })();

  return (
    <AdminDashboard
      metrics={metrics}
      chartData={chartData}
      recentSignups={recentSignups || []}
      recentTransactions={(recentTransactions || []).map((t) => ({
        ...t,
        email: emails[t.user_id] || "—",
      }))}
    />
  );
}
