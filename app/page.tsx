import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'

export default async function Home() {
  const user = await getCurrentUser()

  // Não logado → login
  if (!user) redirect('/login')

  // Logado → área correta conforme o papel
  if (user.role === 'admin') redirect('/admin')
  if (user.role === 'manager') redirect('/dashboard')
  redirect('/home')
}
