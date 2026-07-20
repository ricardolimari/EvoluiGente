import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getUploadUrl } from '@/lib/r2'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('users')
    .select('role, company_id')
    .eq('id', user.id)
    .single()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'manager')) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const fileName    = body?.fileName as string | undefined
  const contentType = body?.contentType as string | undefined
  const trailId      = body?.trailId as string | undefined

  if (!fileName || !contentType || !trailId) {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 })
  }

  // Só pílulas de vídeo ou PDF passam por upload — o "accept" do <input> no
  // navegador é só uma dica visual, não impede uma chamada direta com outro
  // content-type, então valida de novo aqui.
  const isAllowedType = contentType.startsWith('video/') || contentType === 'application/pdf'
  if (!isAllowedType) {
    return NextResponse.json({ error: 'Tipo de arquivo não permitido.' }, { status: 400 })
  }

  const safeName = fileName.replace(/[^a-zA-Z0-9.\-_]/g, '_')
  const key = `${profile.company_id}/${trailId}/${crypto.randomUUID()}-${safeName}`

  const uploadUrl = await getUploadUrl(key, contentType)

  return NextResponse.json({ uploadUrl, key })
}
