"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase-client";

type Wallet = {
  balance: number;
  total_earned: number;
  total_withdrawn: number;
};

type Referral = {
  id: string;
  referred_email: string | null;
  plan: string;
  created_at: string;
  monthly_commission: number;
  months_paid: number;
  months_max: number;
  status: string;
};

type CommissionHistory = {
  id: string;
  created_at: string;
  referred_email: string | null;
  plan: string;
  amount: number;
  month_number: number;
};

const formatAmount = (value: number | null | undefined) =>
  `${(Number(value || 0)).toFixed(2)}$`;

const maskEmail = (email: string | null) => {
  if (!email) return "Anonyme";
  const [local, domain] = email.split("@");
  if (!local || !domain) return "Anonyme";
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
};

export default function ReferralPage() {
  const [loading, setLoading] = useState(true);
  const [loadingWithdraw, setLoadingWithdraw] = useState(false);
  const [error, setError] = useState("");
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [history, setHistory] = useState<CommissionHistory[]>([]);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState("");
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");
        const supabase = createSupabaseBrowserClient();

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          setError("Vous devez être connecté pour voir le programme de parrainage.");
          setLoading(false);
          return;
        }

        const [{ data: profile }, { data: walletData }, { data: referralsData }, { data: historyData }] =
          await Promise.all([
            supabase
              .from("profiles")
              .select("referral_code")
              .eq("id", user.id)
              .single(),
            supabase
              .from("ambassador_wallet")
              .select("balance, total_earned, total_withdrawn")
              .eq("user_id", user.id)
              .single(),
            supabase
              .from("referrals")
              .select(
                "id, referred_email, plan, created_at, monthly_commission, months_paid, months_max, status"
              )
              .eq("referrer_id", user.id)
              .order("created_at", { ascending: false }),
            supabase
              .from("commission_history")
              .select("id, created_at, referred_email, plan, amount, month_number")
              .eq("referrer_id", user.id)
              .order("created_at", { ascending: false }),
          ]);

        setReferralCode(profile?.referral_code || null);

        setWallet(
          walletData || {
            balance: 0,
            total_earned: 0,
            total_withdrawn: 0,
          }
        );
        setReferrals((referralsData as Referral[]) || []);
        setHistory((historyData as CommissionHistory[]) || []);
      } catch (e: any) {
        console.error(e);
        setError(e.message || "Erreur lors du chargement des données.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const referralLink = `https://cliponax.com/register?ref=${
    referralCode || "MONCODE"
  }`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopySuccess("Lien copié !");
      setTimeout(() => setCopySuccess(""), 2000);
    } catch {
      setCopySuccess("Impossible de copier le lien");
      setTimeout(() => setCopySuccess(""), 2000);
    }
  };

  const handleShareWhatsApp = () => {
    const text = `Rejoins CLIPONAX avec mon lien de parrainage : ${referralLink}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleShareTwitter = () => {
    const text = `Je recommande CLIPONAX ! Rejoins avec mon lien de parrainage :`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      text
    )}&url=${encodeURIComponent(referralLink)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleConfirmWithdraw = async () => {
    if (!wallet || wallet.balance < 10 || loadingWithdraw) return;
    try {
      setLoadingWithdraw(true);
      setError("");
      const res = await fetch("/api/referral/withdraw", {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Erreur lors du retrait.");
      }
      const amount = wallet.balance;
      setWallet({
        ...wallet,
        balance: 0,
        total_withdrawn: (wallet.total_withdrawn || 0) + amount,
      });
      setShowWithdrawModal(false);
    } catch (e: any) {
      setError(e.message || "Erreur lors du retrait.");
    } finally {
      setLoadingWithdraw(false);
    }
  };

  const totalReferrals = referrals.length;
  const activeReferrals = referrals.filter(r => r.status === "active").length;
  const gainsTotal = wallet ? wallet.total_earned : 0;
  const gainsMois = history.reduce((acc, h) => {
    const d = new Date(h.created_at);
    const now = new Date();
    if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
      return acc + Number(h.amount || 0);
    }
    return acc;
  }, 0);

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-purple-700">Programme ambassadeur</h1>

      {error && (
        <div className="bg-red-50 text-red-700 px-4 py-2 rounded border border-red-200 text-sm">
          {error}
        </div>
      )}

      {loading && (
        <div className="text-gray-600 text-sm">Chargement du programme de parrainage...</div>
      )}

      {/* SECTION 1 — MON LIEN DE PARRAINAGE */}
      <section className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">
          Mon lien de parrainage
        </h2>
        <p className="text-sm text-gray-600">
          Partage ce lien avec tes amis pour gagner des commissions récurrentes.
        </p>
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded text-sm break-all">
            {referralLink}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleCopyLink}
              className="px-4 py-2 bg-purple-600 text-white text-sm font-semibold rounded hover:bg-purple-700 transition disabled:opacity-50"
              disabled={loading}
            >
              Copier le lien
            </button>
            <button
              onClick={handleShareWhatsApp}
              className="px-4 py-2 bg-green-500 text-white text-sm font-semibold rounded hover:bg-green-600 transition disabled:opacity-50"
              disabled={loading}
            >
              Partager sur WhatsApp
            </button>
            <button
              onClick={handleShareTwitter}
              className="px-4 py-2 bg-blue-500 text-white text-sm font-semibold rounded hover:bg-blue-600 transition disabled:opacity-50"
              disabled={loading}
            >
              Partager sur Twitter/X
            </button>
          </div>
        </div>
        {copySuccess && (
          <div className="text-xs text-purple-600 mt-1">{copySuccess}</div>
        )}
      </section>

      {/* SECTION 2 — MON WALLET */}
      <section className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">Mon wallet</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div>
            <div className="text-xs uppercase text-gray-500">Solde actuel</div>
            <div className="text-3xl font-bold text-purple-700">
              {formatAmount(wallet?.balance || 0)}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase text-gray-500">
              Total gagné depuis le début
            </div>
            <div className="text-lg font-semibold text-gray-800">
              {formatAmount(wallet?.total_earned || 0)}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase text-gray-500">Total retiré</div>
            <div className="text-lg font-semibold text-gray-800">
              {formatAmount(wallet?.total_withdrawn || 0)}
            </div>
          </div>
          <div className="flex flex-col items-start md:items-end gap-2">
            <button
              onClick={() => setShowWithdrawModal(true)}
              disabled={!wallet || wallet.balance < 10 || loadingWithdraw}
              className="px-4 py-2 bg-purple-600 text-white text-sm font-semibold rounded hover:bg-purple-700 transition disabled:opacity-50"
            >
              {loadingWithdraw ? "Traitement..." : "Retirer mes gains"}
            </button>
            <div className="text-xs text-gray-500">
              Minimum de retrait : 10$
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — MES STATISTIQUES */}
      <section className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">Mes statistiques</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-purple-50 border border-purple-100 rounded-lg p-4">
            <div className="text-xs uppercase text-purple-600">
              Nombre total de référés
            </div>
            <div className="text-2xl font-bold text-purple-800">
              {totalReferrals}
            </div>
          </div>
          <div className="bg-purple-50 border border-purple-100 rounded-lg p-4">
            <div className="text-xs uppercase text-purple-600">
              Référés actifs (abonnés)
            </div>
            <div className="text-2xl font-bold text-purple-800">
              {activeReferrals}
            </div>
          </div>
          <div className="bg-purple-50 border border-purple-100 rounded-lg p-4">
            <div className="text-xs uppercase text-purple-600">
              Gains ce mois
            </div>
            <div className="text-2xl font-bold text-purple-800">
              {formatAmount(gainsMois)}
            </div>
          </div>
          <div className="bg-purple-50 border border-purple-100 rounded-lg p-4">
            <div className="text-xs uppercase text-purple-600">
              Gains total
            </div>
            <div className="text-2xl font-bold text-purple-800">
              {formatAmount(gainsTotal)}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 — MES RÉFÉRÉS */}
      <section className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">Mes référés</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs uppercase text-gray-500">
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Plan</th>
                <th className="py-2 pr-4">Date d'inscription</th>
                <th className="py-2 pr-4">Commission mensuelle</th>
                <th className="py-2 pr-4">Mois restants (sur 24)</th>
                <th className="py-2 pr-4">Statut</th>
              </tr>
            </thead>
            <tbody>
              {referrals.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-4 text-center text-gray-500 text-sm"
                  >
                    Aucun référé pour le moment.
                  </td>
                </tr>
              )}
              {referrals.map(ref => {
                const monthsRemaining = Math.max(
                  0,
                  (ref.months_max || 24) - (ref.months_paid || 0)
                );
                return (
                  <tr
                    key={ref.id}
                    className="border-b border-gray-100 text-gray-700"
                  >
                    <td className="py-2 pr-4">
                      {maskEmail(ref.referred_email)}
                    </td>
                    <td className="py-2 pr-4 capitalize">{ref.plan}</td>
                    <td className="py-2 pr-4">
                      {new Date(ref.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-2 pr-4">
                      {formatAmount(ref.monthly_commission)}
                    </td>
                    <td className="py-2 pr-4">{monthsRemaining}</td>
                    <td className="py-2 pr-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          ref.status === "active"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {ref.status === "active" ? "Actif" : "Expiré"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 5 — HISTORIQUE DES GAINS */}
      <section className="bg-white rounded-xl shadow p-6 space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">
          Historique des gains
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs uppercase text-gray-500">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Référé</th>
                <th className="py-2 pr-4">Plan</th>
                <th className="py-2 pr-4">Montant gagné</th>
                <th className="py-2 pr-4">Mois numéro</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-4 text-center text-gray-500 text-sm"
                  >
                    Aucun gain enregistré pour le moment.
                  </td>
                </tr>
              )}
              {history.map(item => (
                <tr
                  key={item.id}
                  className="border-b border-gray-100 text-gray-700"
                >
                  <td className="py-2 pr-4">
                    {new Date(item.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-2 pr-4">
                    {maskEmail(item.referred_email)}
                  </td>
                  <td className="py-2 pr-4 capitalize">{item.plan}</td>
                  <td className="py-2 pr-4">{formatAmount(item.amount)}</td>
                  <td className="py-2 pr-4">{item.month_number}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal de confirmation de retrait */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md space-y-4">
            <h3 className="text-lg font-semibold text-gray-800">
              Confirmer le retrait
            </h3>
            <p className="text-sm text-gray-600">
              Tu es sur le point de demander le retrait de{" "}
              <span className="font-semibold">
                {formatAmount(wallet?.balance || 0)}
              </span>
              . Un administrateur validera ensuite le paiement (Stripe Connect
              manuel).
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowWithdrawModal(false)}
                className="px-4 py-2 text-sm font-semibold text-gray-600 rounded hover:bg-gray-100"
                disabled={loadingWithdraw}
              >
                Annuler
              </button>
              <button
                onClick={handleConfirmWithdraw}
                className="px-4 py-2 bg-purple-600 text-white text-sm font-semibold rounded hover:bg-purple-700 transition disabled:opacity-50"
                disabled={loadingWithdraw}
              >
                {loadingWithdraw ? "Traitement..." : "Confirmer le retrait"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

