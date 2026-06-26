 import { createSupabaseServerClient } from "../../../../lib/supabase-server";
 import LibraryMain from "./LibraryMain";

 export default async function LibraryPage() {
   const supabase = await createSupabaseServerClient();
   const {
     data: { user },
   } = await supabase.auth.getUser();
   let videos = [];
   let shorts = [];
   if (user) {
     const { data: videosData } = await supabase
       .from("videos")
       .select("id, title, status, duration, credits_used, shorts_count, created_at, expires_at")
       .eq("user_id", user.id);
     videos = videosData || [];
     const { data: shortsData } = await supabase
       .from("shorts")
       .select("id, title, duration, created_at")
       .eq("user_id", user.id);
     shorts = shortsData || [];
   }
   return <LibraryMain videos={videos} shorts={shorts} />;
 }
