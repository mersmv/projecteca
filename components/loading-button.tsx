"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface LoadingButtonProps {
    href?: string
    onClick?: () => void | Promise<void>
    children: React.ReactNode
    variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
    size?: "default" | "sm" | "lg" | "icon"
    className?: string
    disabled?: boolean
    loadingText?: string
}

export default function LoadingButton({
    href,
    onClick,
    children,
    variant = "default",
    size = "default",
    className,
    disabled = false,
    loadingText,
}: LoadingButtonProps) {
    const [isLoading, setIsLoading] = useState(false)
    const router = useRouter()

    const handleClick = async () => {
        if (disabled || isLoading) return

        setIsLoading(true)

        try {
            if (href) {
                // Navegación
                router.push(href)
            } else if (onClick) {
                // Función personalizada
                await onClick()
            }
        } catch (error) {
            console.error('Error en LoadingButton:', error)
        } finally {
            // Solo resetear si no hay href (navegación)
            if (!href) {
                setIsLoading(false)
            }
        }
    }

    return (
        <Button
            variant={variant}
            size={size}
            className={cn(className)}
            disabled={disabled || isLoading}
            onClick={handleClick}
        >
            {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {isLoading && loadingText ? loadingText : children}
        </Button>
    )
}

