"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase-client';

export default function SuccessPage() {
  const router = useRouter();
  const [plan, setPlan] = useState('');
  const [credits, setCredits] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDetails = async () => {
      const params = new URLSearchParams(window.location.search);
      const sessionId = params.get('session_id');
      if (!sessionId) return;
      const supabase = createSupabaseBrowserClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase
        .from('profiles')
        .select('plan, credits_remaining')
        .eq('id', user.id)
        .single();
      setPlan(profile?.plan || '');
      setCredits(profile?.credits_remaining || 0);
      setLoading(false);
    };
    fetchDetails();
  }, []);

  if (loading) {
    return (
      <main className="flex flex-col items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-green-500" />
        <p className="mt-4 text-lg font-semibold">Chargement...</p>
      </main>
    );
  }

  return (
    <main className="flex flex-col items-center justify-center h-screen">
      <div className="animate-bounce text-green-500 text-6xl mb-4">✓</div>
      <h1 className="text-3xl font-bold mb-2">Paiement réussi ! 🎉</h1>
      <p className="mb-4">Votre plan <span className="font-semibold">{plan}</span> est maintenant actif</p>
      <p className="mb-6">Crédits ajoutés : <span className="font-bold">{credits}</span></p>
      <button
        className="bg-violet-600 text-white px-6 py-2 rounded font-semibold hover:bg-violet-700 transition"
        onClick={() => router.push('/dashboard')}
      >Aller au dashboard</button>
    </main>
  );
}
