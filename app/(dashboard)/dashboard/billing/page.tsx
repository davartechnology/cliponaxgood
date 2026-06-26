"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase-client';

export default function BillingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState('');
  const [credits, setCredits] = useState(0);
  const [totalCredits, setTotalCredits] = useState(0);
  const [renewal, setRenewal] = useState('');
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createSupabaseBrowserClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase
        .from('profiles')
        .select('plan, credits_remaining, stripe_subscription_id, next_renewal')
        .eq('id', user.id)
        .single();
      setPlan(profile?.plan || '');
      setCredits(profile?.credits_remaining || 0);
      setRenewal(profile?.next_renewal || '');
      setTotalCredits(
        profile?.plan === 'starter' ? 120 : profile?.plan === 'pro' ? 500 : profile?.plan === 'business' ? 2000 : 0
      );
      const { data: txs } = await supabase
        .from('transactions')
        .select('amount, currency, plan, status, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      setTransactions(txs || []);
    };
    fetchData();
  }, []);

  const handleCancel = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch('/api/stripe/cancel', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        router.refresh();
      }
    } catch {}
    setLoading(false);
  };

  return (
    <main className="min-h-screen flex flex-col items-center bg-gray-50 py-12">
      <h1 className="text-3xl font-bold mb-8">Facturation</h1>
      <div className="bg-white rounded-xl shadow-md p-6 w-full max-w-md mb-8">
        <div className="flex items-center mb-4">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${plan === 'starter' ? 'bg-gray-300 text-gray-800' : plan === 'pro' ? 'bg-violet-600 text-white' : 'bg-yellow-400 text-yellow-900'}`}>{plan}</span>
          <span className="ml-4 text-lg font-bold">Crédits : {credits} / {totalCredits}</span>
        </div>
        <div className="mb-4">Prochain renouvellement : <span className="font-semibold">{renewal ? new Date(renewal).toLocaleDateString() : 'N/A'}</span></div>
        <div className="flex gap-4">
          <button
            className="bg-violet-600 text-white px-4 py-2 rounded font-semibold hover:bg-violet-700 transition"
            onClick={() => router.push('/pricing')}
          >Changer de plan</button>
          <button
            className="bg-red-600 text-white px-4 py-2 rounded font-semibold hover:bg-red-700 transition"
            disabled={loading}
            onClick={handleCancel}
          >{loading ? 'Annulation...' : 'Annuler abonnement'}</button>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-md p-6 w-full max-w-2xl">
        <h2 className="text-xl font-bold mb-4">Historique des transactions</h2>
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="text-left">Date</th>
              <th className="text-left">Plan</th>
              <th className="text-left">Montant</th>
              <th className="text-left">Statut</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr><td colSpan={4} className="text-center py-4">Aucune transaction</td></tr>
            ) : (
              transactions.map((tx, i) => (
                <tr key={i}>
                  <td>{new Date(tx.created_at).toLocaleDateString()}</td>
                  <td>{tx.plan}</td>
                  <td>{tx.amount} {tx.currency}</td>
                  <td>{tx.status || 'payé'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
