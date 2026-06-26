import { createSupabaseServerClient } from "../../../../lib/supabase-server";
import AdminWithdrawalsClient from "./AdminWithdrawalsClient";

export default async function AdminWithdrawalsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: withdrawals } = await supabase
    .from("withdrawals")
    .select("id, user_id, amount, status, created_at")
    .order("created_at", { ascending: false });

  const userIds = [...new Set((withdrawals || []).map((w) => w.user_id))];
  let emailByUserId: Record<string, string> = {};
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, email")
      .in("id", userIds);
    (profiles || []).forEach((p) => { emailByUserId[p.id] = p.email || ""; });
  }

  const rows = (withdrawals || []).map((w) => ({
    id: w.id,
    user_id: w.user_id,
    email: emailByUserId[w.user_id] || "—",
    amount: Number(w.amount || 0),
    status: w.status || "pending",
    created_at: w.created_at,
  }));

  return <AdminWithdrawalsClient withdrawals={rows} />;
}
