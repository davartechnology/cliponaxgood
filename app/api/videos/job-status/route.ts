import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

    const jobId = request.nextUrl.searchParams.get('jobId');
    if (!jobId) return NextResponse.json({ error: 'jobId manquant' }, { status: 400 });

    const apiUrl = process.env.PYTHON_API_URL || 'http://localhost:8000';
    const pyRes = await fetch(`${apiUrl}/status/${jobId}`);
    const status = await pyRes.json();

    // Si done, update videos et shorts
    if (status.status === 'done') {
      const { data: video } = await supabase
        .from('videos')
        .select('id, status')
        .eq('job_id', jobId)
        .single();
      if (video && video.status !== 'done') {
        await supabase
          .from('videos')
          .update({ status: 'done', shorts_count: status.shorts.length })
          .eq('id', video.id);
        for (const short of status.shorts) {
          await supabase
            .from('shorts')
            .insert({
              video_id: video.id,
              title: short.title,
              r2_key: short.r2_key,
              duration: short.duration,
              start: short.start,
              end: short.end
            });
        }
        await supabase
          .from('profiles')
          .update({
            videos_processed: supabase.raw('videos_processed + 1'),
            shorts_generated: supabase.raw(`shorts_generated + ${status.shorts.length}`)
          })
          .eq('id', user.id);
      }
    }

    return NextResponse.json(status);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erreur serveur' }, { status: 500 });
  }
}
