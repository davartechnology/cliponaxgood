import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-12-18.acacia',
})

export const STRIPE_PRICES = {
  starter: process.env.STRIPE_STARTER_PRICE_ID!,
  pro: process.env.STRIPE_PRO_PRICE_ID!,
  business: process.env.STRIPE_BUSINESS_PRICE_ID!,
}

export const STRIPE_REF_PRICES = {
  starter: process.env.STRIPE_STARTER_REF_PRICE_ID!,
  pro: process.env.STRIPE_PRO_REF_PRICE_ID!,
  business: process.env.STRIPE_BUSINESS_REF_PRICE_ID!,
}
