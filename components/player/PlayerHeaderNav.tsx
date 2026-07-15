'use client'

import { useState } from 'react'
import Link from 'next/link'
import { LogoutButton } from '@/components/dashboard/LogoutButton'

export function PlayerHeaderNav({ userName }: { userName: string }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Desktop: tudo em linha */}
      <div className="hidden sm:flex items-center gap-4">
        <Link href="/home" className="text-sm text-gray-600 hover:text-gray-900">
          Início
        </Link>
        <Link href="/certificados" className="text-sm text-gray-600 hover:text-gray-900">
          Certificados
        </Link>
        <span className="text-sm text-gray-400">|</span>
        <Link href="/perfil" className="text-sm text-gray-600 hover:text-gray-900">
          {userName}
        </Link>
        <LogoutButton />
      </div>

      {/* Mobile: botão hambúrguer com dropdown */}
      <div className="sm:hidden relative">
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Abrir menu"
          className="h-9 w-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-600"
        >
          ☰
        </button>

        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <div className="absolute right-0 top-11 z-50 w-48 bg-white rounded-xl border border-gray-100 shadow-lg py-2">
              <Link
                href="/home"
                onClick={() => setOpen(false)}
                className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Início
              </Link>
              <Link
                href="/certificados"
                onClick={() => setOpen(false)}
                className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Certificados
              </Link>
              <Link
                href="/perfil"
                onClick={() => setOpen(false)}
                className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 truncate"
              >
                {userName}
              </Link>
              <div className="px-4 py-2 border-t border-gray-100 mt-1">
                <LogoutButton />
              </div>
            </div>
          </>
        )}
      </div>
    </>
  )
}
