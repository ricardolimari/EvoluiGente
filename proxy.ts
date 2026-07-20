import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { RESERVED_COMPANY_SLUGS } from '@/lib/utils'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl

  // Rotas públicas — não precisam de autenticação
  const publicRoutes = ['/', '/login', '/register', '/cadastro', '/recuperar-senha', '/redefinir-senha']
  if (publicRoutes.includes(pathname)) {
    // Se já está logado, redireciona para a área correta
    if (user) {
      const { data: profile } = await supabase
        .from('users')
        .select('role')
        .eq('id', user.id)
        .single()

      if (profile?.role === 'admin') return NextResponse.redirect(new URL('/admin', request.url))
      if (profile?.role === 'manager') return NextResponse.redirect(new URL('/dashboard', request.url))
      return NextResponse.redirect(new URL('/home', request.url))
    }
    return supabaseResponse
  }

  // Página pública de venda de curso da Evolui Store — acessível sem login.
  // Nunca trata como pública se o primeiro segmento for uma rota reservada do
  // app (admin, dashboard, login...) — evita que uma futura rota protegida
  // nesse formato perca proteção, e complementa o denylist de slugs em
  // lib/utils.ts (RESERVED_COMPANY_SLUGS) que impede empresas de usar esses nomes.
  const courseMatch = pathname.match(/^\/([^/]+)\/cursos\/[^/]+$/)
  if (courseMatch && !RESERVED_COMPANY_SLUGS.has(courseMatch[1])) {
    return supabaseResponse
  }

  // Rotas protegidas — exige autenticação
  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = profile?.role

  // Proteção por papel
  if (pathname.startsWith('/admin') && role !== 'admin') {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  if (pathname.startsWith('/dashboard') && !['admin', 'manager'].includes(role ?? '')) {
    return NextResponse.redirect(new URL('/home', request.url))
  }
  if (pathname.startsWith('/home') || pathname.startsWith('/trilha') || pathname.startsWith('/certificados') || pathname === '/perfil') {
    if (role === 'admin') return NextResponse.redirect(new URL('/admin', request.url))
    if (role === 'manager') return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
