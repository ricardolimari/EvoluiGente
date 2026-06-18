'use client'

type CollabStat = { name: string; trails: number; completed: number; avg: number; certs: number }
type TrailStat = { title: string; enrolled: number; completed: number; avg: number }

export function ExportCSVButton({
  collabStats,
  trailStats,
}: {
  collabStats: CollabStat[]
  trailStats: TrailStat[]
}) {
  function escapeCsv(value: string | number) {
    const s = String(value)
    // Envolve em aspas se tiver vírgula, aspas ou quebra de linha
    if (/[",\n;]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }

  function handleExport() {
    const lines: string[] = []

    lines.push('PROGRESSO POR COLABORADOR')
    lines.push(['Colaborador', 'Trilhas', 'Concluídas', 'Certificados', 'Progresso médio (%)'].join(';'))
    for (const c of collabStats) {
      lines.push([c.name, c.trails, c.completed, c.certs, c.avg].map(escapeCsv).join(';'))
    }

    lines.push('')
    lines.push('PROGRESSO POR TRILHA')
    lines.push(['Trilha', 'Matriculados', 'Concluíram', 'Progresso médio (%)'].join(';'))
    for (const t of trailStats) {
      lines.push([t.title, t.enrolled, t.completed, t.avg].map(escapeCsv).join(';'))
    }

    // BOM para acentos abrirem certo no Excel
    const csv = '﻿' + lines.join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <button
      onClick={handleExport}
      className="border border-gray-300 text-gray-700 text-sm font-medium px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
    >
      ⬇ Exportar CSV
    </button>
  )
}
