"use client"

import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface InlineLoaderProps {
    text?: string
    size?: 'sm' | 'md' | 'lg'
    className?: string
}

export default function InlineLoader({
    text = "Cargando...",
    size = 'md',
    className
}: InlineLoaderProps) {
    const sizeClasses = {
        sm: 'w-4 h-4',
        md: 'w-5 h-5',
        lg: 'w-6 h-6'
    }

    const textSizeClasses = {
        sm: 'text-sm',
        md: 'text-base',
        lg: 'text-lg'
    }

    return (
        <div className={cn("flex items-center gap-2 text-gray-600", className)}>
            <Loader2 className={cn("animate-spin", sizeClasses[size])} />
            <span className={textSizeClasses[size]}>{text}</span>
        </div>
    )
}

