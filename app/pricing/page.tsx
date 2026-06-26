"use client";
import PricingCard from './PricingCard';
import { createSupabaseBrowserClient } from '@/lib/supabase-client';
import { useEffect, useState } from 'react';

export default function PricingPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentPlan, setCurrentPlan] = useState('');

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createSupabaseBrowserClient();
      const { data: { user } } = await supabase.auth.getUser();
      setIsLoggedIn(!!user);
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('plan')
          .eq('id', user.id)
          .single();
        setCurrentPlan(profile?.plan || '');
      }
    };
    fetchUser();
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gray-50 py-12">
      <h1 className="text-4xl font-bold text-center mb-2">Choisissez votre plan</h1>
      <p className="text-lg text-gray-600 text-center mb-10">Transformez vos vidéos en shorts viraux</p>
      <div className="flex flex-col md:flex-row gap-8 justify-center">
        <PricingCard
          name="Starter"
          price={5}
          badge="Starter"
          badgeColor="bg-gray-300 text-gray-800"
          credits={120}
          minutes={60}
          shorts={8}
          storage="7 jours"
          subtitles={true}
          currentPlan={currentPlan}
          planKey="starter"
          isLoggedIn={isLoggedIn}
        />
        <PricingCard
          name="Pro"
          price={9}
          badge="Pro"
          badgeColor="bg-violet-600 text-white"
          popular={true}
          credits={500}
          minutes={250}
          shorts={16}
          storage="30 jours"
          subtitles={true}
          support={true}
          currentPlan={currentPlan}
          planKey="pro"
          isLoggedIn={isLoggedIn}
        />
        <PricingCard
          name="Business"
          price={20}
          badge="Business"
          badgeColor="bg-yellow-400 text-yellow-900"
          credits={2000}
          minutes={1000}
          shorts={30}
          storage="90 jours"
          subtitles={true}
          support={true}
          api={true}
          currentPlan={currentPlan}
          planKey="business"
          isLoggedIn={isLoggedIn}
        />
      </div>
    </main>
  );
}
