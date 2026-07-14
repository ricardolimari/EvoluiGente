import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'

export default async function Home() {
  const user = await getCurrentUser()

  if (user) {
    if (user.role === 'admin') redirect('/admin')
    if (user.role === 'manager') redirect('/dashboard')
    redirect('/home')
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="border-b border-gray-100 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="EvoluiGente" className="h-9 w-auto" />
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900 font-medium px-3 py-1.5">
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="text-sm bg-indigo-600 text-white font-medium px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Criar conta grátis
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 pt-20 pb-24 text-center">
        <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
          ✦ Plataforma de microlearning para PMEs brasileiras
        </div>
        <h1 className="text-5xl font-bold text-gray-900 leading-tight max-w-3xl mx-auto">
          Treine sua equipe de forma simples e profissional
        </h1>
        <p className="text-xl text-gray-500 mt-6 max-w-2xl mx-auto">
          Crie trilhas de treinamento com vídeos, textos, quizzes e PDFs.
          Acompanhe o progresso da equipe e emita certificados — tudo na sua marca.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center mt-10">
          <Link
            href="/cadastro"
            className="bg-indigo-600 text-white font-semibold px-8 py-3.5 rounded-xl hover:bg-indigo-700 transition-colors text-base"
          >
            Começar grátis agora
          </Link>
          <Link
            href="/login"
            className="border border-gray-200 text-gray-700 font-semibold px-8 py-3.5 rounded-xl hover:bg-gray-50 transition-colors text-base"
          >
            Já tenho conta
          </Link>
        </div>
        <p className="text-sm text-gray-400 mt-4">Sem cartão de crédito · Plano Starter grátis por 14 dias</p>
      </section>

      {/* Divider */}
      <div className="border-t border-gray-100" />

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-gray-900 text-center">Tudo que sua empresa precisa</h2>
        <p className="text-gray-500 text-center mt-3 max-w-xl mx-auto">
          Da criação do conteúdo ao certificado do colaborador, em uma única plataforma.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          {[
            {
              icon: '📚',
              title: 'Trilhas de treinamento',
              desc: 'Organize o conteúdo em módulos e pílulas de vídeo, texto, quiz e PDF. Publique quando estiver pronto.',
            },
            {
              icon: '🎨',
              title: 'White-label completo',
              desc: 'Sua marca, sua identidade. Configure logo, cor primária e secundária — os colaboradores verão só a sua empresa.',
            },
            {
              icon: '📊',
              title: 'Relatórios e progresso',
              desc: 'Acompanhe quem concluiu o quê, exporte relatórios em CSV e emita certificados automáticos.',
            },
            {
              icon: '❓',
              title: 'Quiz integrado',
              desc: 'Avalie o aprendizado com questões de múltipla escolha embutidas diretamente nas trilhas.',
            },
            {
              icon: '🏆',
              title: 'Certificados automáticos',
              desc: 'Ao concluir uma trilha, o colaborador gera e baixa o certificado personalizado com a sua marca.',
            },
            {
              icon: '👥',
              title: 'Gestão de colaboradores',
              desc: 'Cadastre colaboradores, atribua trilhas individualmente e controle o acesso à plataforma.',
            },
          ].map((f) => (
            <div key={f.title} className="bg-gray-50 rounded-2xl p-6">
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-gray-900">{f.title}</h3>
              <p className="text-sm text-gray-500 mt-2 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-gray-900 text-center">Planos simples e transparentes</h2>
          <p className="text-gray-500 text-center mt-3">Comece grátis. Escale conforme a equipe cresce.</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
            {[
              {
                name: 'Starter',
                price: 'R$ 97',
                users: 'Até 10 colaboradores',
                highlight: false,
                features: ['Trilhas ilimitadas', 'Vídeo, quiz e PDF', 'Certificados automáticos', 'Relatórios básicos'],
              },
              {
                name: 'Growth',
                price: 'R$ 247',
                users: 'Até 50 colaboradores',
                highlight: true,
                features: ['Tudo do Starter', 'White-label completo', 'Exportação de relatórios', 'Suporte prioritário'],
              },
              {
                name: 'Pro',
                price: 'R$ 497',
                users: 'Até 200 colaboradores',
                highlight: false,
                features: ['Tudo do Growth', 'Onboarding assistido', 'Gerente de conta dedicado', 'SLA garantido'],
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`bg-white rounded-2xl p-8 flex flex-col ${
                  plan.highlight ? 'ring-2 ring-indigo-600 shadow-lg' : 'border border-gray-100'
                }`}
              >
                {plan.highlight && (
                  <span className="text-xs font-semibold bg-indigo-600 text-white px-3 py-1 rounded-full self-start mb-4">
                    Mais popular
                  </span>
                )}
                <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                <p className="mt-4">
                  <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                  <span className="text-gray-400 text-sm">/mês</span>
                </p>
                <p className="text-sm text-gray-500 mt-1">{plan.users}</p>
                <ul className="mt-6 space-y-3 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-gray-600">
                      <span className="text-indigo-500 mt-0.5">✓</span> {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/cadastro"
                  className={`mt-8 block text-center text-sm font-semibold py-3 rounded-xl transition-colors ${
                    plan.highlight
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                      : 'border border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Começar grátis
                </Link>
              </div>
            ))}
          </div>

          <p className="text-center text-sm text-gray-400 mt-8">
            Mais de 200 colaboradores?{' '}
            <a href="mailto:contato@evoluigente.com.br" className="text-indigo-600 hover:underline">
              Fale com a gente sobre o Enterprise
            </a>
          </p>
        </div>
      </section>

      {/* CTA final */}
      <section className="max-w-6xl mx-auto px-4 py-20 text-center">
        <h2 className="text-3xl font-bold text-gray-900">Pronto para começar?</h2>
        <p className="text-gray-500 mt-3 max-w-lg mx-auto">
          Crie sua plataforma em minutos. Sem cartão de crédito, sem contrato.
        </p>
        <Link
          href="/cadastro"
          className="inline-block mt-8 bg-indigo-600 text-white font-semibold px-10 py-4 rounded-xl hover:bg-indigo-700 transition-colors text-base"
        >
          Criar conta grátis
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="EvoluiGente" className="h-6 w-auto" />
          <p className="text-xs text-gray-400">© {new Date().getFullYear()} EvoluiGente. Todos os direitos reservados.</p>
          <div className="flex gap-4 text-xs text-gray-400">
            <Link href="/login" className="hover:text-gray-600">Entrar</Link>
            <Link href="/cadastro" className="hover:text-gray-600">Cadastro</Link>
            <a href="mailto:contato@evoluigente.com.br" className="hover:text-gray-600">Contato</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
