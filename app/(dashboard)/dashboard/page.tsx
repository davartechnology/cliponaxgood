import { createSupabaseServerClient } from "../../../lib/supabase-server";
import DashboardMain from "./DashboardMain";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: any = null;
  let stats = {
    credits: 0,
    videos: 0,
    shorts: 0,
    recentVideos: [],
  };
  let firstName = "";

  if (user) {
    const { data: loadedProfile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    profile = loadedProfile;

    stats.credits = profile?.credits_remaining ?? 0;
    firstName = profile?.first_name || profile?.email?.split("@")[0] || "";

    const { count: videosCount } = await supabase
      .from("videos")
      .select("id", { count: "exact" })
      .eq("user_id", user.id);
    stats.videos = videosCount || 0;

    const { count: shortsCount } = await supabase
      .from("shorts")
      .select("id", { count: "exact" })
      .eq("user_id", user.id);
    stats.shorts = shortsCount || 0;

    const { data: recentVideos } = await supabase
      .from("videos")
      .select("id, title, status, shorts_count, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);
    stats.recentVideos = recentVideos || [];
  }

  return (
    <DashboardMain
      firstName={firstName}
      stats={stats}
      plan={profile?.plan}
    />
  );
}
