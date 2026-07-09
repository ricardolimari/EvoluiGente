'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { badgeIcon, badgeLabel } from '@/lib/gamification'

type Question = {
  id: string
  question: string
  options: string[]
}

type Result = {
  correct: number
  total: number
  score: number
  xp_gained: number
  new_badges: string[]
}

export function QuizPlayer({
  questions,
  pillId,
  trailId,
}: {
  questions: Question[]
  pillId: string
  trailId: string
}) {
  const router = useRouter()
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)
  const [result, setResult]   = useState<Result | null>(null)

  const allAnswered = questions.every((q) => answers[q.id] !== undefined)

  async function handleSubmit() {
    setError(null)
    if (!allAnswered) {
      setError('Responda todas as perguntas antes de enviar.')
      return
    }

    setLoading(true)
    const res = await fetch('/api/quiz/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pillId, trailId, answers }),
    })
    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? 'Erro ao enviar o quiz.')
      setLoading(false)
      return
    }

    setResult({ ...data, xp_gained: data.xp_gained ?? 10, new_badges: data.new_badges ?? [] })
    setLoading(false)
    router.refresh()
  }

  // Tela de resultado
  if (result) {
    const aprovado = result.score >= 60
    return (
      <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
        <div className="text-4xl mb-2">{aprovado ? '🎉' : '📝'}</div>
        <h2 className="text-xl font-bold text-gray-900">
          Você acertou {result.correct} de {result.total}
        </h2>
        <p className={`text-3xl font-bold mt-2 ${aprovado ? 'text-green-600' : 'text-amber-600'}`}>
          {result.score}%
        </p>

        {/* XP ganho */}
        <div className="mt-4 inline-flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-full px-4 py-1.5">
          <span className="text-amber-600 font-bold text-sm">⚡ +{result.xp_gained} XP</span>
        </div>

        {/* Conquistas desbloqueadas */}
        {result.new_badges.length > 0 && (
          <div className="mt-4 space-y-1">
            {result.new_badges.map((b) => (
              <p key={b} className="text-sm text-gray-700 font-medium">
                {badgeIcon(b)} {badgeLabel(b)} desbloqueada!
              </p>
            ))}
          </div>
        )}

        <p className="text-gray-500 text-sm mt-4">Pílula concluída.</p>
        <button
          onClick={() => router.push(`/trilha/${trailId}`)}
          className="mt-6 bg-[var(--color-primary)] text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:opacity-90 transition-colors"
        >
          Voltar para a trilha
        </button>
      </div>
    )
  }

  // Tela de perguntas
  return (
    <div className="space-y-4">
      {questions.map((q, idx) => (
        <div key={q.id} className="bg-white rounded-xl border border-gray-100 p-5">
          <h3 className="font-medium text-gray-900">
            {idx + 1}. {q.question}
          </h3>
          <div className="mt-3 space-y-2">
            {q.options.map((opt, i) => (
              <label
                key={i}
                className={`flex items-center gap-3 text-sm border rounded-lg px-3 py-2.5 cursor-pointer transition-colors ${
                  answers[q.id] === i
                    ? 'border-indigo-300 bg-indigo-50'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <input
                  type="radio"
                  name={q.id}
                  checked={answers[q.id] === i}
                  onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: i }))}
                  className="accent-indigo-600"
                />
                <span className="text-gray-800">{opt}</span>
              </label>
            ))}
          </div>
        </div>
      ))}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      <div className="flex justify-end">
        <button
          onClick={handleSubmit}
          disabled={loading || !allAnswered}
          className="bg-green-600 text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Enviando...' : 'Enviar respostas'}
        </button>
      </div>
    </div>
  )
}
