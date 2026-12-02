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
      width={120}
      height={60}
      priority
      className={cn('h-11 w-auto object-contain select-none', className)}
    />
  )
}
