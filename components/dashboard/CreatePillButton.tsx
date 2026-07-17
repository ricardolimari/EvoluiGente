'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/ui/Toast'

type PillType = 'text' | 'video' | 'quiz' | 'pdf'

export function CreatePillButton({
  moduleId,
  nextIndex,
  trailId,
  companyId,
  showWorkloadField = true,
}: {
  moduleId: string
  nextIndex: number
  trailId: string
  companyId: string
  showWorkloadField?: boolean
}) {
  const router = useRouter()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<PillType>('text')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [durationMin, setDurationMin] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setType('text'); setTitle(''); setContent(''); setFile(null); setDurationMin(''); setError(null)
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const supabase = createClient()

    if (type === 'text' || type === 'quiz') {
      const { error: insertError } = await supabase.from('pills').insert({
        module_id: moduleId,
        title: title.trim(),
        type,
        content_text: type === 'text' ? content.trim() : null,
        order_index: nextIndex,
      })
      if (insertError) {
        setError('Erro ao criar pílula. Tente novamente.')
        setLoading(false)
        return
      }
    } else {
      // Vídeo ou PDF: faz upload direto para o Cloudflare R2 via URL pré-assinada
      if (!file) {
        setError('Selecione um arquivo.')
        setLoading(false)
        return
      }

      const urlRes = await fetch('/api/storage/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, contentType: file.type, trailId }),
      })
      const urlData = await urlRes.json()

      if (!urlRes.ok) {
        setError(urlData.error ?? 'Erro ao preparar o upload.')
        setLoading(false)
        return
      }

      const { uploadUrl, key } = urlData as { uploadUrl: string; key: string }

      try {
        const putRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        })

        if (!putRes.ok) {
          setError('Erro no upload do arquivo.')
          setLoading(false)
          return
        }
      } catch {
        setError('Erro de conexão durante o upload. Verifique o CORS do bucket R2 ou tente novamente.')
        setLoading(false)
        return
      }

      const { error: insertError } = await supabase.from('pills').insert({
        module_id: moduleId,
        title: title.trim(),
        type,
        content_url: key,
        order_index: nextIndex,
        ...(type === 'video' && durationMin ? { duration_sec: Math.round(parseFloat(durationMin) * 60) } : {}),
      })

      if (insertError) {
        // desfaz o upload se não conseguiu registrar a pílula
        await fetch('/api/storage/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ keys: [key] }),
        })
        setError('Erro ao criar pílula. Tente novamente.')
        setLoading(false)
        return
      }
    }

    toast('Pílula adicionada!', 'success')
    setOpen(false)
    reset()
    setLoading(false)
    router.refresh()
  }

  const canSubmit =
    type === 'text'
      ? title.trim() && content.trim()
      : type === 'video' || type === 'pdf'
      ? title.trim() && file
      : title.trim() // quiz

  return (
    <>
      <button
        onClick={() => { reset(); setOpen(true) }}
        className="text-[var(--color-primary)] text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors"
      >
        + Pílula
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-lg w-full max-w-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Nova Pílula</h2>

            {/* Seletor de tipo */}
            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={() => setType('text')}
                className={`flex-1 text-sm font-medium px-3 py-2 rounded-lg border transition-colors ${
                  type === 'text'
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                📄 Texto
              </button>
              <button
                type="button"
                onClick={() => setType('video')}
                className={`flex-1 text-sm font-medium px-3 py-2 rounded-lg border transition-colors ${
                  type === 'video'
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                🎬 Vídeo
              </button>
              <button
                type="button"
                onClick={() => setType('quiz')}
                className={`flex-1 text-sm font-medium px-3 py-2 rounded-lg border transition-colors ${
                  type === 'quiz'
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                ❓ Quiz
              </button>
              <button
                type="button"
                onClick={() => setType('pdf')}
                className={`flex-1 text-sm font-medium px-3 py-2 rounded-lg border transition-colors ${
                  type === 'pdf'
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                📎 PDF
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={type === 'text' ? 'Ex: Nossa História' : 'Ex: Tour pela empresa'}
                  required
                  autoFocus
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {type === 'text' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Conteúdo *</label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Escreva o conteúdo que o colaborador vai ler..."
                    rows={6}
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                </div>
              ) : type === 'quiz' ? (
                <div className="bg-indigo-50 border border-indigo-100 text-indigo-700 text-sm rounded-lg px-3 py-3">
                  Após criar, você adiciona as perguntas no editor do quiz.
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {type === 'video' ? 'Arquivo de vídeo *' : 'Arquivo PDF *'}
                  </label>
                  <input
                    type="file"
                    accept={type === 'video' ? 'video/*' : 'application/pdf'}
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    required
                    className="w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    {type === 'video'
                      ? 'Formatos: MP4, WebM. O colaborador conclui ao assistir 80%.'
                      : 'Formato: PDF. O colaborador conclui após visualizar e confirmar.'}
                  </p>
                </div>
              )}

              {type === 'video' && showWorkloadField && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Duração do vídeo (minutos) <span className="text-gray-400 font-normal">— opcional</span>
                  </label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={durationMin}
                    onChange={(e) => setDurationMin(e.target.value)}
                    placeholder="Ex: 12.5"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-xs text-gray-400 mt-1">Usado para calcular a carga horária no certificado.</p>
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="text-sm text-gray-600 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || !canSubmit}
                  className="bg-[var(--color-primary)] text-white text-sm font-medium px-4 py-2 rounded-lg hover:opacity-90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (type === 'video' ? 'Enviando vídeo...' : 'Criando...') : 'Criar Pílula'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
