import { createSupabaseServerClient } from "../../../../lib/supabase-server";
import AdminFinancesClient from "./AdminFinancesClient";

export default async function AdminFinancesPage() {
  const supabase = await createSupabaseServerClient();
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1).toISOString();
  const [
    { data: transactionsToday },
    { data: transactionsMonth },
    { data: transactionsAll },
    { data: transactionsChart },
  ] = await Promise.all([
    supabase.from("transactions").select("amount, plan").gte("created_at", startOfToday),
    supabase.from("transactions").select("amount, plan").gte("created_at", startOfMonth),
    supabase
      .from("transactions")
      .select("id, user_id, amount, plan, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("transactions").select("amount, plan, created_at").gte("created_at", sixMonthsAgo),
  ]);

  const sum = (arr: { amount?: number | null }[]) =>
    arr.reduce((s, t) => s + Number(t.amount || 0) / 100, 0);
  const byPlan = (arr: { amount?: number | null; plan?: string | null }[]) => {
    const o: Record<string, number> = { starter: 0, pro: 0, business: 0 };
    arr.forEach((t) => {
      const p = (t.plan || "starter") as keyof typeof o;
      if (o[p] !== undefined) o[p] += Number(t.amount || 0) / 100;
    });
    return o;
  };

  const revenueToday = sum(transactionsToday || []);
  const revenueMonth = sum(transactionsMonth || []);
  const byPlanMonth = byPlan(transactionsMonth || []);

  const last6Months: { month: string; starter: number; pro: number; business: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = d.toISOString();
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59).toISOString();
    last6Months.push({
      month: d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }),
      starter: 0,
      pro: 0,
      business: 0,
    });
    const idx = last6Months.length - 1;
    (transactionsChart || [])
      .filter((t) => t.created_at >= start && t.created_at <= end)
      .forEach((t) => {
        const p = (t.plan || "starter") as "starter" | "pro" | "business";
        last6Months[idx][p] += Number(t.amount || 0) / 100;
      });
  }

  const userIds = [...new Set((transactionsAll || []).map((t) => t.user_id))];
  let emailByUserId: Record<string, string> = {};
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, email")
      .in("id", userIds);
    (profiles || []).forEach((p) => { emailByUserId[p.id] = p.email || ""; });
  }

  const transactions = (transactionsAll || []).map((t) => ({
    id: t.id,
    email: emailByUserId[t.user_id] || "—",
    plan: t.plan || "—",
    amount: Number(t.amount || 0) / 100,
    created_at: t.created_at,
  }));

  return (
    <AdminFinancesClient
      revenueToday={revenueToday}
      revenueMonth={revenueMonth}
      byPlanMonth={byPlanMonth}
      chartData={last6Months}
      transactions={transactions}
    />
  );
}
