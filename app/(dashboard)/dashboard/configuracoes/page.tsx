import { getCurrentUser } from '@/lib/auth'
import { getBrandConfig } from '@/lib/brand'
import { BrandConfigForm } from '@/components/dashboard/BrandConfigForm'

export default async function ConfiguracoesPage() {
  const user = await getCurrentUser()
  const companyId = user!.company_id!
  const brand = await getBrandConfig(companyId)

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
      <p className="text-gray-500 mt-1">
        Personalize a aparência da plataforma com a marca da sua empresa.
      </p>

      <div className="mt-6">
        <BrandConfigForm
          companyId={companyId}
          initial={{
            platform_name: brand.platform_name,
            logo_url: brand.logo_url,
            primary_color: brand.primary_color,
            secondary_color: brand.secondary_color,
            show_workload_on_certificate: brand.show_workload_on_certificate,
            certificate_template: brand.certificate_template,
          }}
        />
      </div>
    </div>
  )
}
