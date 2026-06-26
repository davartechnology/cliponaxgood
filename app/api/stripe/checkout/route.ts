import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { stripe, STRIPE_PRICES, STRIPE_REF_PRICES } from '@/lib/stripe'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient()
    
    const { data: { user }, error: authError } = 
      await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Non authentifié' }, 
        { status: 401 }
      )
    }

    const { plan } = await request.json()

    if (!['starter', 'pro', 'business'].includes(plan)) {
      return NextResponse.json(
        { error: 'Plan invalide' }, 
        { status: 400 }
      )
    }

    let priceId = STRIPE_PRICES[plan as keyof typeof STRIPE_PRICES]
    
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('stripe_customer_id, email, referred_by')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json(
        { error: 'Profil introuvable' }, 
        { status: 404 }
      )
    }

    if (profile.referred_by) {
      const refPrice =
        STRIPE_REF_PRICES[plan as keyof typeof STRIPE_REF_PRICES]
      if (refPrice) {
        priceId = refPrice
      }
    }

    if (!priceId) {
      return NextResponse.json(
        { error: 'Price ID manquant pour ce plan' }, 
        { status: 400 }
      )
    }

    let customerId = profile.stripe_customer_id

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email || profile.email,
        metadata: { userId: user.id }
      })
      customerId = customer.id

      await supabase
        .from('profiles')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id)
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/pricing`,
      metadata: { 
        userId: user.id, 
        plan,
        referred_by: profile.referred_by || ''
      }
    })

    return NextResponse.json({ url: session.url })

  } catch (error: any) {
    console.error('Stripe checkout error:', error)
    return NextResponse.json(
      { error: error.message || 'Erreur serveur' }, 
      { status: 500 }
    )
  }
}
