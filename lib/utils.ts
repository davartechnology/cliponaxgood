import type { Plan } from '@/types'

export const PLANS = {
  starter: {
    name: 'Starter',
    price: 5,
    credits: 120,
    storage_days: 7,
    description: 'Pour petits créateurs'
  },
  pro: {
    name: 'Pro',
    price: 9,
    credits: 500,
    storage_days: 30,
    description: 'Pour créateurs réguliers'
  },
  business: {
    name: 'Business',
    price: 20,
    credits: 2000,
    storage_days: 90,
    description: 'Pour agences et pros'
  }
}

export const CREDIT_RULES = {
  credits_per_minute: 2,
  shorts_0_20min: 8,
  shorts_21_60min: { min: 12, max: 16 },
  shorts_60plus: { min: 20, max: 30 },
  short_duration: { min: 15, max: 60 }
}

export function calculateCredits(minutes: number): number {
  return Math.ceil(minutes * CREDIT_RULES.credits_per_minute)
}

export function calculateShortsCount(minutesAnalyzed: number): number {
  if (minutesAnalyzed <= 20) return CREDIT_RULES.shorts_0_20min
  if (minutesAnalyzed <= 60) {
    const { min, max } = CREDIT_RULES.shorts_21_60min
    return Math.floor(Math.random() * (max - min + 1)) + min
  }
  const { min, max } = CREDIT_RULES.shorts_60plus
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}m ${secs}s`
}

export function getExpiryDate(plan: Plan): Date {
  const days = PLANS[plan].storage_days
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date
}
