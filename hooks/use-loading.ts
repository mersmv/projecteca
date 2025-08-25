"use client"

import { useState, useCallback } from 'react'

interface UseLoadingReturn {
    isLoading: boolean
    error: string | null
    startLoading: () => void
    stopLoading: () => void
    setError: (error: string | null) => void
    withLoading: <T>(fn: () => Promise<T>) => Promise<T | null>
}

export function useLoading(initialLoading = false): UseLoadingReturn {
    const [isLoading, setIsLoading] = useState(initialLoading)
    const [error, setError] = useState<string | null>(null)

    const startLoading = useCallback(() => {
        setIsLoading(true)
        setError(null)
    }, [])

    const stopLoading = useCallback(() => {
        setIsLoading(false)
    }, [])

    const withLoading = useCallback(async <T>(fn: () => Promise<T>): Promise<T | null> => {
        try {
            startLoading()
            const result = await fn()
            return result
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Error desconocido'
            setError(errorMessage)
            console.error('Error in withLoading:', err)
            return null
        } finally {
            stopLoading()
        }
    }, [startLoading, stopLoading])

    return {
        isLoading,
        error,
        startLoading,
        stopLoading,
        setError,
        withLoading
    }
}

