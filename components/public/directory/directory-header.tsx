'use client'

import { motion } from 'framer-motion'
import type { DirectoryTab } from '@/types'

interface DirectoryHeaderProps {
  activeTab: DirectoryTab
}

export function DirectoryHeader({ activeTab }: DirectoryHeaderProps) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full pb-6 border-b border-border"
    >
      <div className="space-y-1">
        <h1 className="font-sans text-3xl sm:text-4xl font-light tracking-normal text-[#0C354C]">
          {activeTab === 'youth' ? (
            <>
              Iniciativas{' '}
              <span className="font-serif italic font-normal text-[#16587B]">jóvenes</span>
            </>
          ) : activeTab === 'new' ? (
            <>
              Recién <span className="font-serif italic font-normal text-[#16587B]">sumadas</span>
            </>
          ) : (
            <>
              Directorio de{' '}
              <span className="font-serif italic font-normal text-[#16587B]">causas</span>
            </>
          )}
        </h1>
        {activeTab === 'youth' && (
          <p className="font-sans text-sm text-[#0C354C]/75">
            Proyectos liderados por jóvenes y comunidades escolares que buscan generar impacto real.
          </p>
        )}
        {activeTab === 'new' && (
          <p className="font-sans text-sm text-[#0C354C]/75">
            Las causas y organizaciones más recientes que se han integrado a Alia.
          </p>
        )}
      </div>
    </motion.header>
  )
}
