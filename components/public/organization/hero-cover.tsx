'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import { CalendarClock } from 'lucide-react'
import { TEMPORARY_CAUSE_DEFAULT_NOTE } from '@/lib/constants'
import { isOptimizableImageSrc, normalizeImageUrl } from '@/lib/image'

interface HeroCoverProps {
  coverImageUrl: string
  logoUrl: string
  name: string
  isTemporary?: boolean
  temporaryNote?: string | null
}

export function HeroCover({
  coverImageUrl,
  logoUrl,
  name,
  isTemporary = false,
  temporaryNote,
}: HeroCoverProps) {
  const seasonalMessage = temporaryNote?.trim() || TEMPORARY_CAUSE_DEFAULT_NOTE

  return (
    <section className="relative">
      {isTemporary && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          role="status"
          className="mb-5 flex items-start sm:items-center gap-3.5 rounded-xl border border-[#C84B31]/25 bg-[#FAF7F0] px-4 sm:px-5 py-3.5"
        >
          <div className="size-9 rounded-lg border border-[#C84B31]/20 bg-[#C84B31]/10 text-[#C84B31] flex items-center justify-center shrink-0">
            <CalendarClock className="size-4" strokeWidth={1.6} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#9A3823]">
              Causa temporal / de temporada
            </p>
            <p className="font-sans text-sm text-[#0C354C]/85 leading-snug">{seasonalMessage}</p>
          </div>
        </motion.div>
      )}

      {/* Cover Image */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="h-64 sm:h-80 md:h-[400px] w-full rounded-2xl overflow-hidden relative border border-border bg-surface-subtle"
      >
        <Image
          src={normalizeImageUrl(coverImageUrl || '/images/landscape3.jpg')}
          alt={`${name} portada`}
          fill
          priority
          unoptimized={!isOptimizableImageSrc(coverImageUrl || '/images/landscape3.jpg')}
          sizes="(max-width: 1200px) 100vw, 1152px"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
      </motion.div>

      {/* Logo Overlay */}
      <motion.div
        initial={{ scale: 0.9, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="absolute -bottom-14 left-6 md:left-10"
      >
        <div className="size-24 md:size-28 rounded-2xl bg-surface p-2 overflow-hidden border-4 border-background ring-1 ring-border flex items-center justify-center">
          {logoUrl ? (
            <Image
              src={normalizeImageUrl(logoUrl)}
              alt={`${name} logo`}
              width={112}
              height={112}
              unoptimized={!isOptimizableImageSrc(logoUrl)}
              className="size-full object-contain rounded-xl"
            />
          ) : (
            <span className="font-sans font-semibold text-2xl text-primary bg-primary/10 size-full rounded-xl flex items-center justify-center">
              {name.slice(0, 2).toUpperCase()}
            </span>
          )}
        </div>
      </motion.div>
    </section>
  )
}
