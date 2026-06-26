import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function POST(_request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Non authentifié" },
        { status: 401 }
      );
    }

    const { data: wallet, error: walletError } = await supabase
      .from("ambassador_wallet")
      .select("id, balance, total_earned, total_withdrawn")
      .eq("user_id", user.id)
      .single();

    if (walletError || !wallet) {
      return NextResponse.json(
        { error: "Wallet introuvable" },
        { status: 404 }
      );
    }

    const balance = Number(wallet.balance || 0);

    if (balance < 10) {
      return NextResponse.json(
        { error: "Solde insuffisant pour retirer (minimum 10$)" },
        { status: 400 }
      );
    }

    const { error: withdrawError } = await supabase
      .from("withdrawals")
      .insert({
        user_id: user.id,
        amount: balance,
        status: "pending",
      });

    if (withdrawError) {
      return NextResponse.json(
        { error: "Impossible de créer la demande de retrait" },
        { status: 500 }
      );
    }

    const { error: updateWalletError } = await supabase
      .from("ambassador_wallet")
      .update({
        balance: 0,
        total_withdrawn: Number(wallet.total_withdrawn || 0) + balance,
      })
      .eq("id", wallet.id);

    if (updateWalletError) {
      return NextResponse.json(
        { error: "Impossible de mettre à jour le wallet" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Referral withdraw error:", error);
    return NextResponse.json(
      { error: error.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}

