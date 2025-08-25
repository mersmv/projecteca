"use client"

import { Button } from "@/components/ui/button"
import { Loader2, AlertCircle } from "lucide-react"

export function LoadingState({ message = "Cargando..." }: { message?: string }) {
    return (
        <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <span className="ml-2 text-gray-600">{message}</span>
        </div>
    )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
    return (
        <div className="text-center py-12">
            <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
            <p className="text-red-500 text-lg mb-4">{message}</p>
            {onRetry && (
                <Button variant="outline" onClick={onRetry}>
                    Reintentar
                </Button>
            )}
        </div>
    )
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
    return (
        <div className="text-center py-12">
            <p className="text-gray-900 text-lg mb-2 font-medium">{title}</p>
            {description && <p className="text-gray-600 mb-4">{description}</p>}
            {action}
        </div>
    )
} 