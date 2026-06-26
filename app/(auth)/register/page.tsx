"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "../../../lib/supabase-client";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const urlRef = searchParams?.get("ref") || "";
    const storedRef =
      (typeof window !== "undefined" && window.localStorage.getItem("referral_code")) || "";

    const initialRef = urlRef || storedRef || "";
    if (initialRef) {
      setReferralCode(initialRef);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("referral_code", initialRef);
      }
    }
  }, [searchParams]);

  const handleRegister = async () => {
    setError("");
    setSuccess("");
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });
    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      setSuccess("Compte créé ! Vérifie ton email pour confirmer.");

      const newUserId = data?.user?.id;
      const codeToApply =
        referralCode ||
        (typeof window !== "undefined" ? window.localStorage.getItem("referral_code") || "" : "");

      if (newUserId && codeToApply) {
        try {
          await fetch("/api/referral/apply", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              referral_code: codeToApply,
              new_user_id: newUserId,
            }),
          });
        } catch (e) {
          // Erreur silencieuse, l'inscription reste valide
          console.error("Erreur lors de l'application du code de parrainage", e);
        }
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-md flex flex-col items-center">
        <div className="text-3xl font-bold text-purple-600 mb-4">CLIPONAX</div>
        <div className="text-xl font-semibold mb-6">Créer un compte</div>
        <div className="w-full flex flex-col gap-4">
          <div>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full px-4 py-2 rounded border border-gray-300 focus:outline-none focus:border-purple-600"
              disabled={loading}
            />
          </div>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Mot de passe"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-2 rounded border border-gray-300 focus:outline-none focus:border-purple-600"
              disabled={loading}
            />
            <button
              type="button"
              className="absolute right-2 top-2 text-sm text-gray-500"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
            >
              {showPassword ? "Masquer" : "Afficher"}
            </button>
          </div>
          <div>
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Confirmer le mot de passe"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-2 rounded border border-gray-300 focus:outline-none focus:border-purple-600"
              disabled={loading}
            />
          </div>
          <div>
            <input
              type="text"
              placeholder="Code ami (optionnel)"
              value={referralCode}
              onChange={e => setReferralCode(e.target.value)}
              className="w-full px-4 py-2 rounded border border-gray-300 focus:outline-none focus:border-purple-600"
              disabled={loading}
            />
          </div>
          {error && <div className="text-red-600 text-sm mt-2">{error}</div>}
          {success && <div className="text-green-600 text-sm mt-2">{success}</div>}
          <div>
            <button
              className="w-full bg-purple-600 text-white font-semibold py-2 rounded hover:bg-purple-700 transition disabled:opacity-50"
              onClick={handleRegister}
              disabled={loading}
            >
              {loading ? "Création..." : "Créer mon compte"}
            </button>
          </div>
        </div>
        <div className="mt-4 text-sm">
          Déjà un compte ?
          <span
            className="text-purple-600 font-semibold cursor-pointer ml-1 hover:underline"
            onClick={() => router.push("/login")}
          >
            Se connecter
          </span>
        </div>
      </div>
    </div>
  );
}
