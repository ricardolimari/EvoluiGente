'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { buildCertificatePdf, CERTIFICATE_TEMPLATES, type CertificateTemplate } from '@/lib/certificate'

type BrandInitial = {
  platform_name: string
  logo_url: string | null
  primary_color: string
  secondary_color: string
  show_workload_on_certificate: boolean
  certificate_template: CertificateTemplate
}

export function BrandConfigForm({
  companyId,
  initial,
}: {
  companyId: string
  initial: BrandInitial
}) {
  const router = useRouter()
  const [platformName, setPlatformName] = useState(initial.platform_name)
  const [primary, setPrimary] = useState(initial.primary_color)
  const [secondary, setSecondary] = useState(initial.secondary_color)
  const [logoUrl, setLogoUrl] = useState<string | null>(initial.logo_url)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(initial.logo_url)
  const [showWorkload, setShowWorkload] = useState(initial.show_workload_on_certificate)
  const [template, setTemplate] = useState<CertificateTemplate>(initial.certificate_template)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [certPreviewUrl, setCertPreviewUrl] = useState<string | null>(null)
  const [certLoading, setCertLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [maximized, setMaximized] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  // Navegadores mobile (iOS Safari, Chrome Android) não têm visualizador de
  // PDF embutido para <iframe>/<object> — o PDF simplesmente não aparece.
  // Nesses casos abrimos o PDF numa aba nova (visualizador nativo do
  // aparelho) em vez do modal com iframe usado no desktop.
  useEffect(() => {
    setIsMobile(/iPhone|iPad|iPod|Android/i.test(navigator.userAgent))
  }, [])

  function handleLogoChange(file: File | null) {
    setLogoFile(file)
    setLogoPreview(file ? URL.createObjectURL(file) : logoUrl)
  }

  async function generatePreview(templateOverride?: CertificateTemplate) {
    setCertLoading(true)
    try {
      let logoBase64: string | null = null
      if (logoPreview) {
        const res = await fetch(logoPreview)
        const blob = await res.blob()
        logoBase64 = await new Promise((resolve) => {
          const reader = new FileReader()
          reader.onloadend = () => resolve(reader.result as string)
          reader.onerror = () => resolve(null)
          reader.readAsDataURL(blob)
        })
      }

      const doc = await buildCertificatePdf({
        template: templateOverride ?? template,
        collaboratorName: 'Fulano de Tal',
        trailTitle: 'Trilha de Exemplo',
        platformName: platformName || 'Minha Plataforma',
        primaryColor: primary,
        secondaryColor: secondary,
        logoBase64,
        workloadMinutes: 145,
        showWorkload,
        issuedAt: new Date(),
        certificateId: 'pre-visualizacao',
        appUrl: window.location.origin,
      })

      setCertPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return null
      })
      const blob = doc.output('blob')
      setCertPreviewUrl(URL.createObjectURL(blob))
    } finally {
      setCertLoading(false)
    }
  }

  function handleSelectTemplate(id: CertificateTemplate) {
    setTemplate(id)
    generatePreview(id)
  }

  // Gera a miniatura do modelo já salvo assim que a página carrega
  useEffect(() => {
    generatePreview()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function closeModal() {
    setModalOpen(false)
    setMaximized(false)
  }

  function openPreview() {
    if (!certPreviewUrl) return
    if (isMobile) {
      window.open(certPreviewUrl, '_blank')
    } else {
      setModalOpen(true)
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    const supabase = createClient()
    let finalLogoUrl = logoUrl

    // 1) Upload do logo, se houver um novo arquivo
    if (logoFile) {
      const safeName = logoFile.name.replace(/[^a-zA-Z0-9.\-_]/g, '_')
      const path = `${companyId}/${crypto.randomUUID()}-${safeName}`
      const { error: upErr } = await supabase.storage
        .from('logos')
        .upload(path, logoFile, { contentType: logoFile.type, upsert: true })

      if (upErr) {
        setMessage({ type: 'err', text: `Erro no upload do logo: ${upErr.message}` })
        setLoading(false)
        return
      }
      const { data: pub } = supabase.storage.from('logos').getPublicUrl(path)
      finalLogoUrl = pub.publicUrl
    }

    // 2) Upsert da configuração de marca
    const { error } = await supabase.from('brand_configs').upsert(
      {
        company_id: companyId,
        platform_name: platformName.trim() || 'Minha Plataforma',
        logo_url: finalLogoUrl,
        primary_color: primary,
        secondary_color: secondary,
        show_workload_on_certificate: showWorkload,
        certificate_template: template,
      },
      { onConflict: 'company_id' }
    )

    if (error) {
      setMessage({ type: 'err', text: 'Erro ao salvar. Tente novamente.' })
      setLoading(false)
      return
    }

    // 3) Sincroniza nome + slug da empresa (painel do Super Admin e URL pública da Evolui Store)
    await fetch('/api/dashboard/company-name', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: platformName.trim() || 'Minha Plataforma' }),
    })

    setLogoUrl(finalLogoUrl)
    setLogoFile(null)
    setMessage({ type: 'ok', text: 'Configurações salvas! As mudanças aparecem ao recarregar.' })
    setLoading(false)
    router.refresh()
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Formulário */}
      <form onSubmit={handleSave} className="bg-white rounded-xl border border-gray-100 p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nome da plataforma</label>
          <input
            type="text"
            value={platformName}
            onChange={(e) => setPlatformName(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Logo</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleLogoChange(e.target.files?.[0] ?? null)}
            className="w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
          />
          <p className="text-xs text-gray-400 mt-1">
            PNG ou JPG, fundo transparente de preferência. Use um formato horizontal
            (proporção aproximada 3:1, ex: 300x100px) — logos muito quadradas ou muito
            largas podem ficar cortadas no cabeçalho.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="min-w-0">
            <label className="block text-sm font-medium text-gray-700 mb-1">Cor primária</label>
            <div className="flex items-center gap-2 min-w-0">
              <input
                type="color"
                value={primary}
                onChange={(e) => setPrimary(e.target.value)}
                className="h-9 w-12 flex-shrink-0 rounded border border-gray-300 cursor-pointer"
              />
              <input
                type="text"
                value={primary}
                onChange={(e) => setPrimary(e.target.value)}
                className="flex-1 min-w-0 border border-gray-300 rounded-lg px-2 py-2 text-xs uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div className="min-w-0">
            <label className="block text-sm font-medium text-gray-700 mb-1">Cor secundária</label>
            <div className="flex items-center gap-2 min-w-0">
              <input
                type="color"
                value={secondary}
                onChange={(e) => setSecondary(e.target.value)}
                className="h-9 w-12 flex-shrink-0 rounded border border-gray-300 cursor-pointer"
              />
              <input
                type="text"
                value={secondary}
                onChange={(e) => setSecondary(e.target.value)}
                className="flex-1 min-w-0 border border-gray-300 rounded-lg px-2 py-2 text-xs uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Modelo do certificado</label>
          <div className="grid grid-cols-3 gap-2">
            {CERTIFICATE_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTemplate(t.id)}
                title={t.description}
                className={`text-left px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                  template === t.id
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border border-gray-200 rounded-lg px-3 py-2.5">
          <div>
            <p className="text-sm font-medium text-gray-700">Mostrar carga horária no certificado</p>
            <p className="text-xs text-gray-400 mt-0.5">
              Se desativado, some do certificado e do cadastro de vídeos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWorkload((v) => !v)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${
              showWorkload ? 'bg-indigo-600' : 'bg-gray-200'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                showWorkload ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {message && (
          <div
            className={`text-sm rounded-lg px-3 py-2 ${
              message.type === 'ok'
                ? 'bg-green-50 border border-green-200 text-green-700'
                : 'bg-red-50 border border-red-200 text-red-700'
            }`}
          >
            {message.text}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="text-white text-sm font-medium px-4 py-2 rounded-lg transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: primary }}
        >
          {loading ? 'Salvando...' : 'Salvar configurações'}
        </button>
      </form>

      {/* Preview em tempo real */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">Pré-visualização</p>
        <div className="rounded-xl border border-gray-200 overflow-hidden">
          {/* Header simulado */}
          <div className="h-14 px-4 flex items-center gap-3 border-b border-gray-100 bg-white">
            {logoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoPreview} alt="logo" className="h-8 w-auto object-contain" />
            ) : (
              <span className="font-bold" style={{ color: primary }}>
                {platformName || 'Minha Plataforma'}
              </span>
            )}
          </div>
          {/* Faixa de acento (cor secundária) — como aparece de verdade no app */}
          <div className="h-1" style={{ backgroundColor: secondary }} />
          {/* Corpo simulado */}
          <div className="p-5 bg-gray-50 space-y-3">
            <div className="bg-white rounded-lg border border-gray-100 p-4">
              <p className="text-sm font-medium text-gray-900">Trilha de exemplo</p>
              <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: '60%', backgroundColor: primary }} />
              </div>
            </div>
            <button
              className="text-white text-sm font-medium px-4 py-2 rounded-lg w-full"
              style={{ backgroundColor: primary }}
              type="button"
            >
              Botão primário
            </button>
            <p className="text-xs text-gray-400 text-center">
              <span style={{ color: secondary }}>■</span> Cor secundária: faixa de destaque e detalhes do certificado
            </p>
          </div>
        </div>

        <p className="text-sm font-medium text-gray-700 mt-4 mb-2">Certificado — {CERTIFICATE_TEMPLATES.find((t) => t.id === template)?.label}</p>
        {certPreviewUrl ? (
          <button
            type="button"
            onClick={openPreview}
            className="relative w-full h-40 rounded-xl border border-gray-200 overflow-hidden group cursor-pointer bg-gray-50"
            title={isMobile ? 'Toque para abrir o certificado' : 'Clique para ampliar'}
          >
            {isMobile ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-gray-500">
                <span className="text-3xl">📄</span>
                <span className="text-xs font-medium">Toque para abrir o certificado</span>
              </div>
            ) : (
              <>
                <iframe
                  src={`${certPreviewUrl}#toolbar=0&navpanes=0&view=Fit`}
                  className="w-full h-full pointer-events-none"
                  title="Miniatura do certificado"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 text-gray-700 text-xs font-medium px-3 py-1.5 rounded-lg shadow-sm">
                    🔍 Clique para ampliar
                  </span>
                </div>
              </>
            )}
          </button>
        ) : (
          <div className="w-full h-40 rounded-xl border border-dashed border-gray-300 flex items-center justify-center text-sm text-gray-400">
            {certLoading ? 'Gerando...' : 'Selecione um modelo acima para pré-visualizar'}
          </div>
        )}
        <button
          type="button"
          onClick={() => generatePreview()}
          disabled={certLoading}
          className="mt-2 w-full text-sm font-medium px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          {certLoading ? 'Atualizando...' : '🔄 Atualizar pré-visualização'}
        </button>
      </div>

      {modalOpen && certPreviewUrl && (
        <div
          className={`fixed inset-0 bg-black/40 flex items-center justify-center z-50 ${maximized ? '' : 'p-4'}`}
        >
          <div
            className={`bg-white flex flex-col ${
              maximized ? 'w-screen h-screen rounded-none' : 'rounded-2xl shadow-lg w-full max-w-4xl h-[85vh]'
            }`}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <p className="text-sm font-medium text-gray-900">Pré-visualização do certificado</p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setMaximized((v) => !v)}
                  title={maximized ? 'Restaurar' : 'Maximizar'}
                  className="text-gray-400 hover:text-gray-700 text-lg leading-none"
                >
                  {maximized ? '🗗' : '⛶'}
                </button>
                <button
                  onClick={closeModal}
                  title="Fechar"
                  className="text-gray-400 hover:text-gray-700 text-xl leading-none"
                >
                  ✕
                </button>
              </div>
            </div>
            <iframe
              src={certPreviewUrl}
              className={`flex-1 ${maximized ? '' : 'rounded-b-2xl'}`}
              title="Pré-visualização do certificado"
            />
          </div>
        </div>
      )}
    </div>
  )
}
