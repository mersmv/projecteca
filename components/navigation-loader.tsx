"use client"

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { Loader2 } from 'lucide-react'

export default function NavigationLoader() {
    const [isLoading, setIsLoading] = useState(false)
    const pathname = usePathname()

    useEffect(() => {
        let timeoutId: NodeJS.Timeout

        const handleStart = () => {
            // Pequeño delay para evitar flashes en navegaciones rápidas
            timeoutId = setTimeout(() => setIsLoading(true), 100)
        }

        const handleComplete = () => {
            clearTimeout(timeoutId)
            setIsLoading(false)
        }

        // Interceptar clicks en enlaces
        const handleClick = (e: MouseEvent) => {
            const target = e.target as HTMLElement
            const link = target.closest('a')

            if (link && link.href && !link.href.startsWith('#') && !link.target) {
                const url = new URL(link.href)
                // Solo mostrar loader para navegación interna
                if (url.origin === window.location.origin && url.pathname !== pathname) {
                    handleStart()
                }
            }
        }

        // Interceptar botones con navegación programática
        const handleButtonClick = (e: MouseEvent) => {
            const target = e.target as HTMLElement
            const button = target.closest('button')

            if (button && (
                button.textContent?.includes('Ver Proyecto') ||
                button.textContent?.includes('Editar') ||
                button.textContent?.includes('Nuevo Proyecto') ||
                button.textContent?.includes('Crear Proyecto')
            )) {
                handleStart()
            }
        }

        document.addEventListener('click', handleClick)
        document.addEventListener('click', handleButtonClick)

        // Limpiar loading cuando cambia la ruta
        handleComplete()

        return () => {
            document.removeEventListener('click', handleClick)
            document.removeEventListener('click', handleButtonClick)
            clearTimeout(timeoutId)
        }
    }, [pathname])

    if (!isLoading) return null

    return (
        <div className="fixed top-0 left-0 right-0 z-50">
            {/* Barra de progreso */}
            <div className="h-1 bg-blue-600 animate-pulse shadow-lg">
                <div className="h-full bg-blue-400 animate-pulse"></div>
            </div>

            {/* Spinner overlay sutil */}
            <div className="absolute top-4 right-4 bg-white rounded-full p-2 shadow-lg border">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            </div>
        </div>
    )
}

