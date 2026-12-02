import { Quote } from 'lucide-react'
import { AboutContent } from '../about-content'
import type { ImpactTestimony } from '@/types'

export interface AboutTabProps {
  name: string
  shortDescription: string
  fullDescription: string | null
  galleryImages: string[]
  impactTestimony?: ImpactTestimony | null
}

export function AboutTab({
  name,
  shortDescription,
  fullDescription,
  galleryImages,
  impactTestimony,
}: AboutTabProps) {
  return (
    <div className="py-2 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-1.5">
        <h2 className="font-sans text-2xl font-semibold text-foreground">Propósito y misión</h2>
        <p className="font-sans text-foreground-secondary text-sm max-w-2xl">
          Conoce el trabajo, historia y labor comunitaria de {name}.
        </p>
      </div>

      <AboutContent
        name={name}
        shortDescription={shortDescription}
        fullDescription={fullDescription}
        galleryImages={galleryImages}
      />

      {impactTestimony?.quote && (
        <figure className="rounded-2xl border border-[#DFD5C0] bg-[#FAF7F0] p-6 sm:p-8 space-y-4">
          <Quote className="size-7 text-[#16587B]/40" strokeWidth={1.5} aria-hidden="true" />
          <blockquote className="font-serif italic text-xl sm:text-2xl leading-[1.35] text-[#0C354C]">
            &ldquo;{impactTestimony.quote}&rdquo;
          </blockquote>
          {(impactTestimony.author || impactTestimony.role) && (
            <figcaption className="pt-2 border-t border-[#DFD5C0]/70 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#0C354C]/75">
              {impactTestimony.author && (
                <span className="font-medium text-[#0C354C]">{impactTestimony.author}</span>
              )}
              {impactTestimony.author && impactTestimony.role && <span>·</span>}
              {impactTestimony.role && <span>{impactTestimony.role}</span>}
            </figcaption>
          )}
        </figure>
      )}
    </div>
  )
}
