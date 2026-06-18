'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function AddQuestionForm({ pillId, nextIndex }: { pillId: string; nextIndex: number }) {
  const router = useRouter()
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState<string[]>(['', ''])
  const [correctIndex, setCorrectIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function updateOption(i: number, value: string) {
    setOptions((prev) => prev.map((o, idx) => (idx === i ? value : o)))
  }

  function addOption() {
    if (options.length < 5) setOptions((prev) => [...prev, ''])
  }

  function removeOption(i: number) {
    if (options.length <= 2) return
    setOptions((prev) => prev.filter((_, idx) => idx !== i))
    // Ajusta o índice da correta se necessário
    if (correctIndex === i) setCorrectIndex(0)
    else if (correctIndex > i) setCorrectIndex(correctIndex - 1)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const cleaned = options.map((o) => o.trim())
    if (!question.trim() || cleaned.some((o) => !o)) {
      setError('Preencha a pergunta e todas as opções.')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error: insertError } = await supabase.from('quiz_questions').insert({
      pill_id: pillId,
      question: question.trim(),
      options: cleaned,
      correct_index: correctIndex,
      order_index: nextIndex,
    })

    if (insertError) {
      setError('Erro ao salvar a pergunta. Tente novamente.')
      setLoading(false)
      return
    }

    // Limpa o formulário para a próxima pergunta
    setQuestion('')
    setOptions(['', ''])
    setCorrectIndex(0)
    setLoading(false)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 p-5 space-y-4">
      <h3 className="font-semibold text-gray-900">Nova pergunta</h3>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Pergunta *</label>
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ex: Em que ano a empresa foi fundada?"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Opções * <span className="text-gray-400 font-normal">(marque a correta)</span>
        </label>
        <div className="space-y-2">
          {options.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="radio"
                name="correct"
                checked={correctIndex === i}
                onChange={() => setCorrectIndex(i)}
                className="accent-green-600"
              />
              <input
                type="text"
                value={opt}
                onChange={(e) => updateOption(i, e.target.value)}
                placeholder={`Opção ${i + 1}`}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeOption(i)}
                  className="text-gray-300 hover:text-red-600 transition-colors"
                  title="Remover opção"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
        {options.length < 5 && (
          <button
            type="button"
            onClick={addOption}
            className="text-[var(--color-primary)] text-sm font-medium mt-2 hover:underline"
          >
            + Adicionar opção
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="bg-[var(--color-primary)] text-white text-sm font-medium px-4 py-2 rounded-lg hover:opacity-90 transition-colors disabled:opacity-50"
      >
        {loading ? 'Salvando...' : 'Adicionar pergunta'}
      </button>
    </form>
  )
}
