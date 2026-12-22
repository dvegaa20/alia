import Image from 'next/image'
import { Prose } from '@/components/ui/prose'
import { isOptimizableImageSrc, normalizeImageUrl } from '@/lib/image'
import { cn } from '@/lib/utils'

interface AboutContentProps {
  name: string
  shortDescription: string
  fullDescription: string | null
  galleryImages?: string[]
}

export function AboutContent({
  name,
  shortDescription,
  fullDescription,
  galleryImages = [],
}: AboutContentProps) {
  const validImages = galleryImages.filter((src) => Boolean(src && src.trim()))

  return (
    <div className="space-y-10">
      {/* Description Prose */}
      <div className="space-y-4">
        <Prose content={fullDescription || shortDescription} size="base" />
      </div>

      {/* Adaptive Gallery Grid (1..4 photos, all visible on mobile & desktop) */}
      {validImages.length > 0 && (
        <div
          className={cn(
            'grid gap-4',
            validImages.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
          )}
        >
          {validImages.slice(0, 4).map((img, index) => {
            const isHeroSpan = validImages.length === 3 && index === 0
            const aspectClass =
              validImages.length === 1 || isHeroSpan ? 'aspect-[16/9]' : 'aspect-[4/3]'

            return (
              <div
                key={`${img}-${index}`}
                className={cn(
                  'relative overflow-hidden rounded-2xl border border-border bg-surface',
                  aspectClass,
                  isHeroSpan && 'sm:col-span-2'
                )}
              >
                <Image
                  src={normalizeImageUrl(img)}
                  alt={`${name} galería ${index + 1}`}
                  fill
                  unoptimized={!isOptimizableImageSrc(img)}
                  sizes={
                    validImages.length === 1 || isHeroSpan
                      ? '(max-width: 1024px) 100vw, 800px'
                      : '(max-width: 640px) 100vw, 400px'
                  }
                  className="object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
