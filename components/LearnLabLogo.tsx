import Image from 'next/image'
import { withBasePath } from '@/lib/base-path'

type LearnLabLogoProps = {
  compact?: boolean
  className?: string
  priority?: boolean
}

export function LearnLabLogo({ compact = false, className = '', priority = false }: LearnLabLogoProps) {
  if (compact) {
    return (
      <Image
        src={withBasePath('/brand/learnlab-favicon.png')}
        alt="LearnLab"
        width={40}
        height={40}
        priority={priority}
        className={`size-9 object-contain ${className}`}
      />
    )
  }

  return (
    <Image
      src={withBasePath('/brand/learnlab-wordmark.png')}
      alt="LearnLab"
      width={181}
      height={35}
      priority={priority}
      className={`h-8 w-auto object-contain ${className}`}
    />
  )
}
