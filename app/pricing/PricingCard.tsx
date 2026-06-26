"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
// ...existing code...

interface PricingCardProps {
  name: string;
  price: number;
  badge: string;
  badgeColor: string;
  popular?: boolean;
  credits: number;
  minutes: number;
  shorts: number;
  storage: string;
  subtitles: boolean;
  support?: boolean;
  api?: boolean;
  currentPlan: string;
  planKey: 'starter' | 'pro' | 'business';
  isLoggedIn: boolean;
}

export default function PricingCard({
  name,
  price,
  badge,
  badgeColor,
  popular,
  credits,
  minutes,
  shorts,
  storage,
  subtitles,
  support,
  api,
  currentPlan,
  planKey,
  isLoggedIn,
}: PricingCardProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleCheckout = async (plan: string) => {
    try {
      setLoading(true);
      if (!isLoggedIn) {
        router.push('/register');
        setLoading(false);
        return;
      }
      if (currentPlan === planKey) return;
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan })
      });
      const data = await response.json();
      console.log('Checkout response:', data);
      if (data.error) {
        alert('Erreur: ' + data.error);
        setLoading(false);
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert('URL de paiement manquante');
        setLoading(false);
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Erreur de connexion');
      setLoading(false);
    }
  };

  return (
    <div className={`relative flex flex-col items-center bg-white rounded-xl shadow-md p-6 w-full max-w-xs ${popular ? 'border-2 border-violet-600 scale-105' : 'border border-gray-200'} transition`}> 
      <div className={`absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-semibold ${badgeColor}`}>{badge}</div>
      {popular && <div className="absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-semibold bg-violet-600 text-white">Populaire</div>}
      <div className="mt-8 text-4xl font-bold">{price}$ <span className="text-lg font-normal">/mois</span></div>
      <ul className="mt-6 mb-6 text-sm text-gray-700 space-y-2">
        <li>{credits} crédits/mois</li>
        <li>{minutes} minutes analysées/mois</li>
        <li>Jusqu'à {shorts} shorts par vidéo</li>
        <li>Stockage {storage}</li>
        <li>{subtitles ? 'Sous-titres automatiques' : ''}</li>
        {support && <li>Support prioritaire</li>}
        {api && <li>API Access (bientôt)</li>}
      </ul>
      <button
        className={`w-full py-2 rounded font-semibold text-white ${currentPlan === planKey ? 'bg-gray-400 cursor-not-allowed' : 'bg-violet-600 hover:bg-violet-700'} transition`}
        disabled={currentPlan === planKey || loading}
        onClick={() => handleCheckout(planKey)}
      >
        {loading ? 'Chargement...' : currentPlan === planKey ? 'Plan actuel' : 'Commencer'}
      </button>
    </div>
  );
}
