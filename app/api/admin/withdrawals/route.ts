import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createClient } from "@supabase/supabase-js";

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const { withdrawalId, action } = await request.json();
    if (!withdrawalId || !["approve", "reject"].includes(action)) {
      return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data: withdrawal, error: fetchError } = await supabase
      .from("withdrawals")
      .select("id, user_id, amount, status")
      .eq("id", withdrawalId)
      .single();

    if (fetchError || !withdrawal || withdrawal.status !== "pending") {
      return NextResponse.json({ error: "Retrait introuvable ou déjà traité" }, { status: 400 });
    }

    if (action === "approve") {
      const { error: updateError } = await supabase
        .from("withdrawals")
        .update({ status: "approved" })
        .eq("id", withdrawalId);
      if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });
      return NextResponse.json({ success: true });
    }

    const { data: wallet } = await supabase
      .from("ambassador_wallet")
      .select("id, balance, total_withdrawn")
      .eq("user_id", withdrawal.user_id)
      .single();

    if (wallet) {
      const amount = Number(withdrawal.amount || 0);
      await supabase
        .from("ambassador_wallet")
        .update({
          balance: Number(wallet.balance || 0) + amount,
          total_withdrawn: Math.max(0, Number(wallet.total_withdrawn || 0) - amount),
        })
        .eq("id", wallet.id);
    }

    const { error: updateError } = await supabase
      .from("withdrawals")
      .update({ status: "rejected" })
      .eq("id", withdrawalId);

    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    console.error("withdrawals PATCH error:", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
