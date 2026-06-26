import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createClient } from '@supabase/supabase-js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const CREDITS: Record<string, number> = {
  starter: 120,
  pro: 500,
  business: 2000
}

const COMMISSIONS: Record<string, number> = {
  starter: 1,
  pro: 2,
  business: 3
}

export async function POST(request: NextRequest) {
  let body: string
  let event: any

  try {
    body = await request.text()
  } catch {
    return NextResponse.json({ error: 'Cannot read body' }, { status: 400 })
  }

  const sig = request.headers.get('stripe-signature')
  if (!sig) {
    return NextResponse.json({ error: 'No signature' }, { status: 400 })
  }

  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (err: any) {
    console.error('❌ Signature error:', err.message)
    return NextResponse.json({ error: err.message }, { status: 400 })
  }

  console.log('✅ Webhook received:', event.type)

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object
    const userId = session.metadata?.userId
    const plan = session.metadata?.plan
    const referredBy = session.metadata?.referred_by

    console.log('userId:', userId, '| plan:', plan, '| referredBy:', referredBy)

    if (userId && plan && CREDITS[plan]) {
      const { error } = await supabase
        .from('profiles')
        .update({
          plan,
          credits_remaining: CREDITS[plan],
          stripe_subscription_id: session.subscription
        })
        .eq('id', userId)

      if (error) {
        console.error('❌ Supabase error:', error.message)
      } else {
        console.log('✅ Updated:', plan, CREDITS[plan], 'credits')
      }

      await supabase.from('transactions').insert({
        user_id: userId,
        amount: session.amount_total || 0,
        currency: session.currency || 'usd',
        plan,
        stripe_payment_id: session.payment_intent
      })
    }

    if (userId && plan && referredBy && COMMISSIONS[plan]) {
      const commission = COMMISSIONS[plan]

      const { data: referral } = await supabase
        .from('referrals')
        .insert({
          referrer_id: referredBy,
          referred_user_id: userId,
          plan,
          monthly_commission: commission,
          months_paid: 1,
          months_max: 24,
          status: 'active'
        })
        .select('id')
        .single()

      const { data: wallet } = await supabase
        .from('ambassador_wallet')
        .select('id, balance, total_earned, total_withdrawn')
        .eq('user_id', referredBy)
        .single()
        .catch(() => ({ data: null as any }))

      if (!wallet) {
        await supabase.from('ambassador_wallet').insert({
          user_id: referredBy,
          balance: commission,
          total_earned: commission,
          total_withdrawn: 0
        })
      } else {
        await supabase
          .from('ambassador_wallet')
          .update({
            balance: (wallet.balance || 0) + commission,
            total_earned: (wallet.total_earned || 0) + commission
          })
          .eq('id', wallet.id)
      }

      await supabase.from('commission_history').insert({
        referrer_id: referredBy,
        referred_user_id: userId,
        referral_id: referral?.id,
        plan,
        amount: commission,
        month_number: 1
      })
    }
  }

  if (event.type === 'invoice.payment_succeeded') {
    const invoice = event.data.object

    if (invoice.billing_reason !== 'subscription_cycle') {
      return NextResponse.json({ received: true })
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('id, plan, referred_by')
      .eq('stripe_customer_id', invoice.customer)
      .single()

    if (profile) {
      await supabase
        .from('profiles')
        .update({ credits_remaining: CREDITS[profile.plan] || 120 })
        .eq('id', profile.id)
      console.log('✅ Credits renewed')

      if (profile.referred_by && COMMISSIONS[profile.plan]) {
        const commission = COMMISSIONS[profile.plan]

        const { data: referral } = await supabase
          .from('referrals')
          .select('id, months_paid, months_max')
          .eq('referrer_id', profile.referred_by)
          .eq('referred_user_id', profile.id)
          .eq('status', 'active')
          .lt('months_paid', 24)
          .single()

        if (referral) {
          const newMonthsPaid = (referral.months_paid || 0) + 1

          await supabase
            .from('referrals')
            .update({
              months_paid: newMonthsPaid,
              status: newMonthsPaid >= (referral.months_max || 24) ? 'expired' : 'active'
            })
            .eq('id', referral.id)

          const { data: wallet } = await supabase
            .from('ambassador_wallet')
            .select('id, balance, total_earned, total_withdrawn')
            .eq('user_id', profile.referred_by)
            .single()
            .catch(() => ({ data: null as any }))

          if (!wallet) {
            await supabase.from('ambassador_wallet').insert({
              user_id: profile.referred_by,
              balance: commission,
              total_earned: commission,
              total_withdrawn: 0
            })
          } else {
            await supabase
              .from('ambassador_wallet')
              .update({
                balance: (wallet.balance || 0) + commission,
                total_earned: (wallet.total_earned || 0) + commission
              })
              .eq('id', wallet.id)
          }

          await supabase.from('commission_history').insert({
            referrer_id: profile.referred_by,
            referred_user_id: profile.id,
            referral_id: referral.id,
            plan: profile.plan,
            amount: commission,
            month_number: newMonthsPaid
          })
        }
      }
    }
  }

  if (event.type === 'customer.subscription.deleted') {
    const sub = event.data.object
    await supabase
      .from('profiles')
      .update({ plan: 'starter', credits_remaining: 120, stripe_subscription_id: null })
      .eq('stripe_customer_id', sub.customer)
    console.log('✅ Reverted to starter')
  }

  return NextResponse.json({ received: true })
}