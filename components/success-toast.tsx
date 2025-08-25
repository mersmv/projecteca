"use client"

import { useEffect } from 'react'
import { CheckCircle, X } from 'lucide-react'

interface SuccessToastProps {
    message: string
    description?: string
    onClose: () => void
    duration?: number
}

export default function SuccessToast({
    message,
    description,
    onClose,
    duration = 4000
}: SuccessToastProps) {
    useEffect(() => {
        const timer = setTimeout(onClose, duration)
        return () => clearTimeout(timer)
    }, [onClose, duration])

    return (
        <div className="fixed top-4 right-4 z-50 bg-white border border-green-200 rounded-lg shadow-lg p-4 min-w-80 max-w-md">
            <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{message}</p>
                    {description && (
                        <p className="text-sm text-gray-500 mt-1">{description}</p>
                    )}
                </div>
                <button
                    onClick={onClose}
                    className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            {/* Barra de progreso */}
            <div className="mt-3 bg-gray-200 rounded-full h-1 overflow-hidden">
                <div
                    className="h-full bg-green-500 rounded-full animate-[shrink_4s_linear_forwards]"
                    style={{
                        animation: `shrink ${duration}ms linear forwards`
                    }}
                />
            </div>

            <style jsx>{`
        @keyframes shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
        </div>
    )
}

