import Image from 'next/image'
import { cn } from '@/lib/utils'

interface AliaLogoProps {
  className?: string
}

export function AliaLogo({ className }: AliaLogoProps) {
  return (
    <Image
      src="/images/Alia.svg"
      alt="Alia"
      width={210}
      height={78}
      priority
      className={cn('h-10 w-auto object-contain select-none', className)}
    />
  )
}
