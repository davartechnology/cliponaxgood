import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const referralCode = body?.referral_code as string | undefined;
    const newUserId = body?.new_user_id as string | undefined;

    if (!referralCode || !newUserId) {
      return NextResponse.json(
        { error: "Paramètres manquants" },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseAdminClient();

    const { data: referrer, error: referrerError } = await supabase
      .from("profiles")
      .select("id")
      .eq("referral_code", referralCode)
      .single();

    if (referrerError || !referrer) {
      return NextResponse.json({
        success: true,
        referrer_found: false,
      });
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ referred_by: referrer.id })
      .eq("id", newUserId);

    if (updateError) {
      return NextResponse.json(
        { error: "Impossible de lier le parrain", details: updateError.message },
        { status: 500 }
      );
    }

    const { data: wallet } = await supabase
      .from("ambassador_wallet")
      .select("id")
      .eq("user_id", referrer.id)
      .single()
      .catch(() => ({ data: null as any }));

    if (!wallet) {
      await supabase.from("ambassador_wallet").insert({
        user_id: referrer.id,
        balance: 0,
        total_earned: 0,
        total_withdrawn: 0,
      });
    }

    return NextResponse.json({
      success: true,
      referrer_found: true,
    });
  } catch (error: any) {
    console.error("Referral apply error:", error);
    return NextResponse.json(
      { error: error.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}

