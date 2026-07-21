export type UserRole = 'admin' | 'manager' | 'collaborator' | 'external'
export type GatewayType = 'asaas' | 'iugu' | 'pagarme' | 'stripe'
export type PurchaseStatus = 'pending' | 'paid' | 'refunded'
export type TrailStatus = 'draft' | 'published' | 'archived'
export type PillType = 'video' | 'text' | 'quiz' | 'pdf'
export type EnrollmentStatus = 'pending' | 'in_progress' | 'completed'
export type Plan = 'starter' | 'growth' | 'pro' | 'enterprise'

export interface Company {
  id: string
  name: string
  slug: string
  plan: Plan
  max_users: number
  active: boolean
  created_at: string
  updated_at: string
}

export interface BrandConfig {
  id: string
  company_id: string
  platform_name: string
  logo_url: string | null
  primary_color: string
  secondary_color: string
  show_workload_on_certificate: boolean
  certificate_template: 'diagonal' | 'classico' | 'minimalista'
  custom_domain: string | null
  created_at: string
  updated_at: string
}

export interface User {
  id: string
  company_id: string | null
  full_name: string
  email: string
  role: UserRole
  avatar_url: string | null
  active: boolean
  xp: number
  created_at: string
  updated_at: string
}

export interface Badge {
  id: string
  name: string
  description: string
  icon: string
  created_at: string
}

export interface UserBadge {
  id: string
  user_id: string
  badge_id: string
  awarded_at: string
}

export interface Trail {
  id: string
  company_id: string
  created_by: string
  title: string
  description: string | null
  cover_url: string | null
  status: TrailStatus
  order_index: number
  is_public_for_sale: boolean
  price_cents: number | null
  currency: string
  slug: string | null
  created_at: string
  updated_at: string
}

export interface CompanyPaymentGateway {
  id: string
  company_id: string
  gateway_type: GatewayType
  credentials: { ciphertext: string }
  webhook_secret_encrypted: string | null
  active: boolean
  created_at: string
  updated_at: string
}

export interface ExternalCustomer {
  id: string
  auth_user_id: string
  email: string
  name: string
  created_at: string
}

export interface ExternalPurchase {
  id: string
  external_customer_id: string
  trail_id: string
  company_id: string
  gateway_transaction_id: string
  status: PurchaseStatus
  paid_at: string | null
  created_at: string
}

export interface Module {
  id: string
  trail_id: string
  title: string
  description: string | null
  order_index: number
  created_at: string
  updated_at: string
}

export interface Pill {
  id: string
  module_id: string
  title: string
  type: PillType
  content_url: string | null
  content_text: string | null
  duration_sec: number | null
  order_index: number
  created_at: string
  updated_at: string
}

export interface QuizQuestion {
  id: string
  pill_id: string
  question: string
  options: string[]
  correct_index: number
  order_index: number
  created_at: string
}

export interface Enrollment {
  id: string
  user_id: string
  trail_id: string
  assigned_by: string | null
  status: EnrollmentStatus
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface Progress {
  id: string
  enrollment_id: string
  pill_id: string
  completed: boolean
  score: number | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface ImprovementSuggestion {
  id: string
  user_id: string
  company_id: string | null
  message: string
  created_at: string
}

export interface Certificate {
  id: string
  enrollment_id: string
  user_id: string
  trail_id: string
  issued_at: string
  certificate_url: string | null
}
