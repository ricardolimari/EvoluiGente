import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { ProfileForm } from '@/components/dashboard/ProfileForm'

export default async function ColaboradorPerfilPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Meu perfil</h1>
      <p className="text-gray-500 mt-1">Atualize seu nome, e-mail ou senha.</p>

      <div className="mt-6">
        <ProfileForm initialName={user.full_name} initialEmail={user.email} />
      </div>
    </div>
  )
}
