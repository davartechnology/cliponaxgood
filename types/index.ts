export type Plan = 'starter' | 'pro' | 'business'

export type VideoStatus =
  'pending' | 'downloading' | 'transcribing' |
  'analyzing' | 'generating' | 'done' | 'error'

export type Profile = {
  id: string
  email: string
  plan: Plan
  credits_remaining: number
  credits_used_total: number
  videos_processed: number
  shorts_generated: number
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  is_admin: boolean
  created_at: string
}

export type Video = {
  id: string
  user_id: string
  title: string
  source_url: string | null
  source_type: 'youtube' | 'drive' | 'upload'
  duration_seconds: number
  duration_analyzed: number
  credits_used: number
  status: VideoStatus
  error_message: string | null
  shorts_count: number
  created_at: string
  expires_at: string
}

export type Short = {
  id: string
  video_id: string
  user_id: string
  title: string
  duration_seconds: number
  r2_key: string
  r2_url: string | null
  download_count: number
  created_at: string
}

export type Transaction = {
  id: string
  user_id: string
  amount: number
  currency: string
  plan: Plan
  stripe_payment_id: string
  created_at: string
}
