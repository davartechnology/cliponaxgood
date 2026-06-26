import { createSupabaseServerClient } from "../../../../lib/supabase-server";
import AdminUsersClient from "./AdminUsersClient";

export default async function AdminUsersPage() {
  const supabase = await createSupabaseServerClient();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, email, plan, credits_remaining, created_at")
    .order("created_at", { ascending: false });

  const userIds = (profiles || []).map((p) => p.id);
  let videosCount: Record<string, number> = {};
  let shortsCount: Record<string, number> = {};

  if (userIds.length > 0) {
    const [videosRes, shortsRes] = await Promise.all([
      supabase.from("videos").select("user_id"),
      supabase.from("shorts").select("user_id"),
    ]);
    (videosRes.data || []).forEach((v) => {
      videosCount[v.user_id] = (videosCount[v.user_id] || 0) + 1;
    });
    (shortsRes.data || []).forEach((s) => {
      shortsCount[s.user_id] = (shortsCount[s.user_id] || 0) + 1;
    });
  }

  const users = (profiles || []).map((p) => ({
    id: p.id,
    email: p.email || "",
    plan: p.plan || "starter",
    credits_remaining: p.credits_remaining ?? 0,
    videos_count: videosCount[p.id] || 0,
    shorts_count: shortsCount[p.id] || 0,
    created_at: p.created_at,
  }));

  return <AdminUsersClient initialUsers={users} />;
}
