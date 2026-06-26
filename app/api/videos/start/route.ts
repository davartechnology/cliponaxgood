import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const body = await request.json();
    console.log('📦 Body received:', body);
    
    const { url, source_type, minutes_to_analyze, title, duration_seconds } = body;
    
    if (!url || !minutes_to_analyze || !title) {
      console.error('❌ Missing data:', { url, minutes_to_analyze, title });
      return NextResponse.json({ error: 'Données manquantes' }, { status: 400 });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('credits_remaining')
      .eq('id', user.id)
      .single();

    if (profileError) {
      console.error('❌ Profile error:', profileError);
      return NextResponse.json({ error: 'Profil introuvable' }, { status: 404 });
    }

    const credits_needed = Math.ceil(minutes_to_analyze * 2);
    
    if (!profile || profile.credits_remaining < credits_needed) {
      return NextResponse.json(
        { error: 'Crédits insuffisants', credits_needed }, 
        { status: 402 }
      );
    }

    console.log('💾 Inserting video...');

    const { data: video, error: videoError } = await supabase
      .from('videos')
      .insert({
        user_id: user.id,
        source_url: url,
        source_type: source_type || 'youtube',
        title,
        duration_seconds: duration_seconds || 0,
        status: 'pending',
        duration_analyzed: minutes_to_analyze * 60,
        credits_used: credits_needed
      })
      .select()
      .single();

    if (videoError) {
      console.error('❌ Video insert error:', videoError);
      return NextResponse.json({ error: videoError.message }, { status: 500 });
    }

    console.log('✅ Video created:', video.id);

    await supabase
      .from('profiles')
      .update({ credits_remaining: profile.credits_remaining - credits_needed })
      .eq('id', user.id);

    const apiUrl = process.env.PYTHON_API_URL || 'http://localhost:8000';
    console.log('🐍 Calling Python API:', apiUrl);

    const pyRes = await fetch(`${apiUrl}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url,
        user_id: user.id,
        video_id: video.id,
        minutes_to_analyze,
        source_type: source_type || 'youtube'
      })
    });

    console.log('🐍 Python response status:', pyRes.status);

    if (!pyRes.ok) {
      const errorText = await pyRes.text();
      console.error('❌ Python API error:', errorText);
      return NextResponse.json(
        { error: 'Erreur API Python: ' + errorText }, 
        { status: 500 }
      );
    }

    const pyData = await pyRes.json();
    console.log('✅ Job created:', pyData);
    
    const job_id = pyData.job_id;

    return NextResponse.json({ video_id: video.id, job_id });

  } catch (error: any) {
    console.error('❌ FATAL ERROR:', error.message, error.stack);
    return NextResponse.json(
      { error: error.message || 'Erreur serveur' }, 
      { status: 500 }
    );
  }
}