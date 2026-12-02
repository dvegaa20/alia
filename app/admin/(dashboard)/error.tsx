'use client'

import { Button } from '@/components/ui/button'
import { AlertTriangle, RotateCcw } from 'lucide-react'

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="text-center space-y-6 max-w-md">
        <div className="mx-auto w-16 h-16 rounded-xl bg-[#C84B31]/12 border border-[#C84B31]/25 flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-[#C84B31]" />
        </div>
        <div className="space-y-2">
          <h1 className="font-sans font-light text-2xl text-[#0C354C]">Error del servidor</h1>
          <p className="text-[#0C354C]/70 text-sm">
            No se pudo cargar el panel. Verifica tu conexión o intenta de nuevo.
          </p>
        </div>
        <Button
          onClick={() => reset()}
          variant="default"
          className="rounded-[4px] bg-[#16587B] hover:bg-[#0C354C] text-white gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Reintentar
        </Button>
      </div>
    </div>
  )
}
