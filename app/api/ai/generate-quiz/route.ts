import { NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getDownloadUrl } from '@/lib/r2'

type GeneratedQuestion = {
  question: string
  options: string[]
  correct_index: number
}

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: 'Serviço de IA não configurado. Adicione ANTHROPIC_API_KEY ao .env.local.' }, { status: 503 })
  }

  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('users')
    .select('role, company_id')
    .eq('id', user.id)
    .single()

  if (!profile || !['admin', 'manager'].includes(profile.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  if (!body) {
    return NextResponse.json({ error: 'Body inválido.' }, { status: 400 })
  }

  const {
    sourcePillId,
    contentText,
    numQuestions = 5,
    numAlternatives = 4,
    difficulty = 'auto',
  } = body as {
    sourcePillId?: string
    contentText?: string
    numQuestions: number
    numAlternatives: number
    difficulty: 'auto' | 'easy' | 'medium' | 'hard'
  }

  if (!sourcePillId && !contentText?.trim()) {
    return NextResponse.json({ error: 'Forneça uma pílula de origem ou texto.' }, { status: 400 })
  }

  const clampedQuestions = Math.min(20, Math.max(2, numQuestions))
  const clampedAlternatives = Math.min(5, Math.max(2, numAlternatives))

  const difficultyLabel: Record<string, string> = {
    auto: 'adequado ao conteúdo',
    easy: 'fácil (conceitos básicos)',
    medium: 'médio (aplicação do conhecimento)',
    hard: 'difícil (análise e síntese)',
  }

  const promptText = buildPrompt(clampedQuestions, clampedAlternatives, difficultyLabel[difficulty] ?? 'adequado ao conteúdo')

  let messageContent: Anthropic.ContentBlockParam[]

  if (sourcePillId) {
    const admin = createAdminClient()
    const { data: pill } = await admin
      .from('pills')
      .select('type, content_text, content_url, title, modules!inner(trails!inner(company_id))')
      .eq('id', sourcePillId)
      .single()

    // Garante que a pílula pertence à empresa do usuário — sem isso, um gestor
    // poderia passar o ID de qualquer pílula (inclusive de outra empresa) e
    // receber o conteúdo confidencial dela processado pela IA.
    const pillCompanyId = (
      pill as unknown as { modules: { trails: { company_id: string } } } | null
    )?.modules?.trails?.company_id

    if (!pill || pillCompanyId !== profile.company_id) {
      return NextResponse.json({ error: 'Pílula de origem não encontrada.' }, { status: 404 })
    }

    if (pill.type === 'text' && pill.content_text) {
      messageContent = [
        { type: 'text', text: `Conteúdo da pílula "${pill.title}":\n\n${pill.content_text}` },
        { type: 'text', text: promptText },
      ]
    } else if (pill.type === 'pdf' && pill.content_url) {
      const signedUrl = await getDownloadUrl(pill.content_url, 60)

      const pdfResponse = await fetch(signedUrl)
      if (!pdfResponse.ok) {
        return NextResponse.json({ error: 'Erro ao baixar o PDF.' }, { status: 500 })
      }

      const pdfBuffer = await pdfResponse.arrayBuffer()
      const pdfBase64 = Buffer.from(pdfBuffer).toString('base64')

      messageContent = [
        {
          type: 'document',
          source: { type: 'base64', media_type: 'application/pdf', data: pdfBase64 },
        },
        { type: 'text', text: promptText },
      ]
    } else {
      return NextResponse.json({ error: 'Tipo de pílula não suportado para geração de quiz.' }, { status: 400 })
    }
  } else {
    messageContent = [
      { type: 'text', text: `Conteúdo:\n\n${contentText}` },
      { type: 'text', text: promptText },
    ]
  }

  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 4096,
    messages: [{ role: 'user', content: messageContent }],
  })

  const rawText = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')

  const jsonMatch = rawText.match(/```json\s*([\s\S]*?)\s*```/) ?? rawText.match(/(\[[\s\S]*\])/)
  if (!jsonMatch) {
    return NextResponse.json({ error: 'A IA não retornou um formato válido. Tente novamente.' }, { status: 500 })
  }

  let questions: GeneratedQuestion[]
  try {
    questions = JSON.parse(jsonMatch[1])
  } catch {
    return NextResponse.json({ error: 'Erro ao interpretar a resposta da IA.' }, { status: 500 })
  }

  if (!Array.isArray(questions) || questions.length === 0) {
    return NextResponse.json({ error: 'A IA não gerou perguntas válidas.' }, { status: 500 })
  }

  const valid = questions.filter(
    (q) =>
      typeof q.question === 'string' &&
      Array.isArray(q.options) &&
      q.options.length >= 2 &&
      typeof q.correct_index === 'number'
  )

  return NextResponse.json({ questions: valid })
}

function buildPrompt(numQuestions: number, numAlternatives: number, difficulty: string): string {
  return `Com base no conteúdo acima, gere exatamente ${numQuestions} perguntas de múltipla escolha com ${numAlternatives} alternativas cada.

Nível de dificuldade: ${difficulty}.

Regras:
- Cada pergunta deve testar o entendimento real do conteúdo
- Apenas uma alternativa deve ser correta
- As alternativas incorretas devem ser plausíveis e relacionadas ao tema
- As perguntas devem variar em formato (conceitual, aplicação, exemplo)
- Não repita perguntas similares

Retorne APENAS um JSON válido no formato abaixo, sem nenhum texto adicional:

\`\`\`json
[
  {
    "question": "Texto da pergunta?",
    "options": ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D"],
    "correct_index": 0
  }
]
\`\`\``
}
