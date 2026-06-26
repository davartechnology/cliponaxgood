import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase-server";

export async function PATCH(request: Request) {
  const { videoId, title } = await request.json();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ success: false }, { status: 401 });
  // Vérifie propriété
  const { data: video } = await supabase
    .from("videos")
    .select("user_id")
    .eq("id", videoId)
    .single();
  if (!video || video.user_id !== user.id) return NextResponse.json({ success: false }, { status: 403 });
  await supabase.from("videos").update({ title }).eq("id", videoId);
  return NextResponse.json({ success: true });
