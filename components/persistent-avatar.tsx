"use client"

import { useState, useEffect } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

interface PersistentAvatarProps {
  src?: string | null
  alt?: string
  fallback?: string
  className?: string
}

export default function PersistentAvatar({
  src,
  alt = 'Avatar',
  fallback = 'U',
  className
}: PersistentAvatarProps) {
  const [currentSrc, setCurrentSrc] = useState<string | null>(null)
  const [hasError, setHasError] = useState(false)

  // Actualizar src cuando cambie, solo si es diferente
  useEffect(() => {
    if (src && src !== currentSrc && !hasError) {
      setCurrentSrc(src)
      setHasError(false)
    }
  }, [src, currentSrc, hasError])

  const handleError = () => {
    setHasError(true)
    setCurrentSrc(null)
  }

  const handleLoad = () => {
    setHasError(false)
  }

  // Determinar qué mostrar
  const shouldShowImage = currentSrc && !hasError
  const shouldShowFallback = !currentSrc || hasError

  return (
    <Avatar className={cn("relative", className)}>
      {shouldShowImage && (
        <AvatarImage 
          src={currentSrc} 
          alt={alt}
          onError={handleError}
          onLoad={handleLoad}
          className="object-cover"
        />
      )}
      {shouldShowFallback && (
        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white font-medium">
          {fallback}
        </AvatarFallback>
      )}
    </Avatar>
  )
}
