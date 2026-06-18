import { getCurrentUser } from '@/lib/auth'
import { ProfileForm } from '@/components/dashboard/ProfileForm'

export default async function PerfilPage() {
  const user = await getCurrentUser()

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Meu perfil</h1>
      <p className="text-gray-500 mt-1">Atualize seus dados de acesso.</p>

      <div className="mt-6">
        <ProfileForm initialName={user!.full_name} initialEmail={user!.email} />
      </div>
    </div>
  )
}
