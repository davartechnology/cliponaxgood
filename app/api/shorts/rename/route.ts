import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase-server";

export async function PATCH(request: Request) {
  const { shortId, title } = await request.json();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ success: false }, { status: 401 });
  // Vérifie propriété
  const { data: short } = await supabase
    .from("shorts")
    .select("user_id")
    .eq("id", shortId)
    .single();
  if (!short || short.user_id !== user.id) return NextResponse.json({ success: false }, { status: 403 });
  await supabase.from("shorts").update({ title }).eq("id", shortId);
  return NextResponse.json({ success: true });
