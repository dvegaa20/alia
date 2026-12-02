import ReactMarkdown from 'react-markdown'
import { cn } from '@/lib/utils'

interface ProseProps {
  content: string | null | undefined
  size?: 'sm' | 'base' | 'lg' | 'xl'
  className?: string
}

const sizeClasses = {
  sm: 'text-sm',
  base: 'text-[15px]',
  lg: 'text-base',
  xl: 'text-lg',
}

/**
 * Renders markdown content with Tailwind v4 editorial styling and safe link sanitization.
 */
export function Prose({ content, size = 'base', className }: ProseProps) {
  if (!content) return null

  return (
    <div
      className={cn(
        'max-w-none font-sans leading-relaxed text-foreground-secondary',
        '[&_p]:text-foreground-secondary [&_p]:leading-relaxed [&_p+p]:mt-3.5',
        '[&_strong]:text-foreground [&_strong]:font-semibold',
        '[&_em]:italic',
        '[&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-1 [&_li]:text-foreground-secondary',
        '[&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-5',
        '[&_h1]:font-sans [&_h1]:font-semibold [&_h1]:text-foreground [&_h1]:mt-4 [&_h1]:mb-2',
        '[&_h2]:font-sans [&_h2]:font-semibold [&_h2]:text-foreground [&_h2]:mt-4 [&_h2]:mb-2',
        '[&_h3]:font-sans [&_h3]:font-semibold [&_h3]:text-foreground [&_h3]:mt-3 [&_h3]:mb-1.5',
        '[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:text-primary-hover',
        sizeClasses[size],
        className
      )}
    >
      <ReactMarkdown
        components={{
          a: ({ href, children }) => {
            const safeHref = href && /^https?:\/\/|^mailto:|^tel:/i.test(href) ? href : '#'
            return (
              <a href={safeHref} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            )
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
