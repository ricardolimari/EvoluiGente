import { createClient } from '@/lib/supabase/server'
import type { BrandConfig } from '@/lib/types'

export const DEFAULT_BRAND: Pick<
  BrandConfig,
  | 'platform_name'
  | 'logo_url'
  | 'primary_color'
  | 'secondary_color'
  | 'show_workload_on_certificate'
  | 'certificate_template'
> = {
  platform_name: 'EvoluiGente',
  logo_url: null,
  primary_color: '#6366F1',
  secondary_color: '#F59E0B',
  show_workload_on_certificate: true,
  certificate_template: 'diagonal',
}

/**
 * Retorna a configuração de marca da empresa, com fallback para os
 * valores padrão caso ainda não exista.
 */
export async function getBrandConfig(companyId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('brand_configs')
    .select('*')
    .eq('company_id', companyId)
    .maybeSingle()

  if (!data) return DEFAULT_BRAND
  return data as BrandConfig
}
