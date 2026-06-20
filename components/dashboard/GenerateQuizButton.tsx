'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type SourcePill = {
  id: string
  title: string
  type: 'text' | 'pdf'
}

type GeneratedQuestion = {
  question: string
  options: string[]
  correct_index: number
}

type Step = 'idle' | 'config' | 'generating' | 'review'
type Difficulty = 'auto' | 'easy' | 'medium' | 'hard'
type SourceMode = 'pill' | 'text'

export function GenerateQuizButton({
  pillId,
  nextIndex,
  sourcePills,
}: {
  pillId: string
  nextIndex: number
  sourcePills: SourcePill[]
}) {
  const router = useRouter()
  const [step, setStep] = useState<Step>('idle')
  const [sourceMode, setSourceMode] = useState<SourceMode>(sourcePills.length > 0 ? 'pill' : 'text')
  const [sourcePillId, setSourcePillId] = useState(sourcePills[0]?.id ?? '')
  const [contentText, setContentText] = useState('')
  const [numQuestions, setNumQuestions] = useState(5)
  const [numAlternatives, setNumAlternatives] = useState(4)
  const [difficulty, setDifficulty] = useState<Difficulty>('auto')
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function open() {
    setStep('config')
    setError(null)
  }

  function close() {
    setStep('idle')
    setError(null)
  }

  function updateOption(qi: number, oi: number, value: string) {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qi ? { ...q, options: q.options.map((o, j) => (j === oi ? value : o)) } : q
      )
    )
  }

  function updateQuestion(qi: number, value: string) {
    setQuestions((prev) => prev.map((q, i) => (i === qi ? { ...q, question: value } : q)))
  }

  function setCorrect(qi: number, oi: number) {
    setQuestions((prev) => prev.map((q, i) => (i === qi ? { ...q, correct_index: oi } : q)))
  }

  function removeQuestion(qi: number) {
    setQuestions((prev) => prev.filter((_, i) => i !== qi))
  }

  async function handleGenerate() {
    if (sourceMode === 'pill' && !sourcePillId) {
      setError('Selecione uma pílula de origem.')
      return
    }
    if (sourceMode === 'text' && !contentText.trim()) {
      setError('Cole ou escreva o conteúdo de referência.')
      return
    }

    setError(null)
    setStep('generating')

    const res = await fetch('/api/ai/generate-quiz', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sourcePillId: sourceMode === 'pill' ? sourcePillId : undefined,
        contentText: sourceMode === 'text' ? contentText : undefined,
        numQuestions,
        numAlternatives,
        difficulty,
      }),
    })

    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      setError(data.error ?? 'Erro ao gerar perguntas.')
      setStep('config')
      return
    }

    setQuestions(data.questions)
    setStep('review')
  }

  async function handleSave() {
    if (questions.length === 0) return
    setSaving(true)
    const supabase = createClient()

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      await supabase.from('quiz_questions').insert({
        pill_id: pillId,
        question: q.question.trim(),
        options: q.options.map((o) => o.trim()),
        correct_index: q.correct_index,
        order_index: nextIndex + i,
      })
    }

    setSaving(false)
    close()
    router.refresh()
  }

  if (step === 'idle') {
    return (
      <button
        onClick={open}
        className="flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-lg border border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition-colors"
      >
        ✨ Gerar com IA
      </button>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">
            {step === 'config' ? '✨ Gerar Quiz com IA' : step === 'generating' ? '✨ Gerando perguntas...' : `✨ Revisar ${questions.length} perguntas`}
          </h2>
          {step !== 'generating' && (
            <button onClick={close} className="text-gray-400 hover:text-gray-700 text-xl leading-none">✕</button>
          )}
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">
          {/* Config step */}
          {step === 'config' && (
            <>
              {/* Source */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Conteúdo de referência</label>
                <div className="flex gap-2 mb-3">
                  {sourcePills.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSourceMode('pill')}
                      className={`flex-1 text-sm font-medium px-3 py-2 rounded-lg border transition-colors ${
                        sourceMode === 'pill'
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      📎 Usar pílula
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSourceMode('text')}
                    className={`flex-1 text-sm font-medium px-3 py-2 rounded-lg border transition-colors ${
                      sourceMode === 'text'
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    📝 Colar texto
                  </button>
                </div>

                {sourceMode === 'pill' && sourcePills.length > 0 && (
                  <select
                    value={sourcePillId}
                    onChange={(e) => setSourcePillId(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {sourcePills.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.type === 'pdf' ? '📎' : '📄'} {p.title}
                      </option>
                    ))}
                  </select>
                )}

                {sourceMode === 'text' && (
                  <textarea
                    value={contentText}
                    onChange={(e) => setContentText(e.target.value)}
                    placeholder="Cole aqui o conteúdo que a IA usará para criar as perguntas..."
                    rows={5}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                )}
              </div>

              {/* Config */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nº de perguntas
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={numQuestions}
                    onChange={(e) => setNumQuestions(parseInt(e.target.value) || 5)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nº de alternativas
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={5}
                    value={numAlternatives}
                    onChange={(e) => setNumAlternatives(parseInt(e.target.value) || 4)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Dificuldade</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['auto', 'easy', 'medium', 'hard'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`text-sm font-medium px-2 py-2 rounded-lg border transition-colors ${
                        difficulty === d
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {d === 'auto' ? '🤖 Auto' : d === 'easy' ? '🟢 Fácil' : d === 'medium' ? '🟡 Médio' : '🔴 Difícil'}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                  {error}
                </div>
              )}
            </>
          )}

          {/* Generating */}
          {step === 'generating' && (
            <div className="py-12 flex flex-col items-center gap-4">
              <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
              <p className="text-sm text-gray-600 text-center">
                A IA está lendo o conteúdo e criando as perguntas...
                <br />
                <span className="text-gray-400">Isso pode levar alguns segundos.</span>
              </p>
            </div>
          )}

          {/* Review */}
          {step === 'review' && (
            <div className="space-y-4">
              <p className="text-sm text-gray-500">
                Revise e edite as perguntas antes de salvar. Marque o radio da alternativa correta.
              </p>

              {questions.map((q, qi) => (
                <div key={qi} className="border border-gray-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-start gap-2">
                    <span className="text-xs font-bold text-gray-400 mt-1 min-w-[20px]">{qi + 1}.</span>
                    <input
                      type="text"
                      value={q.question}
                      onChange={(e) => updateQuestion(qi, e.target.value)}
                      className="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => removeQuestion(qi)}
                      className="text-gray-300 hover:text-red-500 transition-colors text-sm"
                      title="Remover pergunta"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="space-y-1.5 pl-6">
                    {q.options.map((opt, oi) => (
                      <div key={oi} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct-${qi}`}
                          checked={q.correct_index === oi}
                          onChange={() => setCorrect(qi, oi)}
                          className="accent-green-600 shrink-0"
                        />
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => updateOption(qi, oi, e.target.value)}
                          className={`flex-1 border rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                            q.correct_index === oi
                              ? 'border-green-300 bg-green-50 text-green-800'
                              : 'border-gray-200'
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {questions.length === 0 && (
                <div className="text-center text-gray-400 py-6 text-sm">
                  Todas as perguntas foram removidas.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex justify-between items-center gap-3">
          {step === 'config' && (
            <>
              <button
                onClick={close}
                className="text-sm text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleGenerate}
                className="bg-indigo-600 text-white text-sm font-medium px-5 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2"
              >
                ✨ Gerar perguntas
              </button>
            </>
          )}

          {step === 'review' && (
            <>
              <button
                onClick={() => { setError(null); setStep('config') }}
                className="text-sm text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                ← Gerar novamente
              </button>
              <button
                onClick={handleSave}
                disabled={saving || questions.length === 0}
                className="bg-green-600 text-white text-sm font-medium px-5 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {saving ? 'Salvando...' : `Salvar ${questions.length} perguntas`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
