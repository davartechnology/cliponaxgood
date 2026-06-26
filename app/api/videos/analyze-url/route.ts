import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    if (!url) return NextResponse.json({ error: 'URL manquante' }, { status: 400 });

    const apiUrl = process.env.PYTHON_API_URL || 'http://localhost:8000';
    const res = await fetch(`${apiUrl}/video-info?url=${encodeURIComponent(url)}`);
    const data = await res.json();

    if (res.status !== 200) {
      if (data.detail && data.detail.includes('blocked')) {
        return NextResponse.json({ error: 'YouTube bloqué' }, { status: 403 });
      }
      return NextResponse.json({ error: data.detail || 'Erreur analyse vidéo' }, { status: 400 });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erreur serveur' }, { status: 500 });
  }
}
