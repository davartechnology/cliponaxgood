import { createSupabaseServerClient } from "../../../../lib/supabase-server";
import AdminVideosClient from "./AdminVideosClient";

export default async function AdminVideosPage() {
  const supabase = await createSupabaseServerClient();
  const { data: videos } = await supabase
    .from("videos")
    .select("id, user_id, title, status, duration_seconds, credits_used, shorts_count, created_at")
    .order("created_at", { ascending: false });

  const userIds = [...new Set((videos || []).map((v) => v.user_id))];
  let emailByUserId: Record<string, string> = {};
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, email")
      .in("id", userIds);
    (profiles || []).forEach((p) => { emailByUserId[p.id] = p.email || ""; });
  }

  const rows = (videos || []).map((v) => ({
    id: v.id,
    user_id: v.user_id,
    email: emailByUserId[v.user_id] || "—",
    title: v.title,
    status: v.status,
    duration_seconds: v.duration_seconds,
    credits_used: v.credits_used,
    shorts_count: v.shorts_count ?? 0,
    created_at: v.created_at,
  }));

  return <AdminVideosClient videos={rows} />;
}
