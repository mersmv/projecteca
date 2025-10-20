"use client"

import React from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Lock, User, MessageSquare, Upload, Plus, Eye, Settings } from "lucide-react"
import { useAuth } from "@/hooks/use-auth"

interface AuthGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requiredAuth?: boolean;
  showLoginPrompt?: boolean;
  feature?: string;
  className?: string;
}

interface RestrictedActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  action: string;
  description?: string;
}

// Componente principal AuthGuard
export function AuthGuard({
  children,
  fallback,
  requiredAuth = true,
  showLoginPrompt = true,
  feature = "esta función",
  className = ""
}: AuthGuardProps) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className={`flex items-center justify-center p-4 ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (requiredAuth && !user) {
    if (fallback) {
      return <>{fallback}</>
    }

    if (showLoginPrompt) {
      return (
        <Card className={`border-amber-200 bg-amber-50 ${className}`}>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-full">
                <Lock className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <CardTitle className="text-amber-900">Acceso Restringido</CardTitle>
                <CardDescription className="text-amber-700">
                  Necesitas iniciar sesión para acceder a {feature}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Button asChild size="sm">
                <Link href="/login">
                  <User className="w-4 h-4 mr-2" />
                  Iniciar Sesión
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-blue-600 hover:text-blue-700">
                <Link href="/register">
                  Registrarse
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )
    }

    return null
  }

  return <>{children}</>
}

// Modal para acciones restringidas
export function RestrictedActionModal({ isOpen, onClose, action, description }: RestrictedActionModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-amber-100 rounded-full">
              <Lock className="w-5 h-5 text-amber-600" />
            </div>
            <DialogTitle className="text-amber-900">Acceso Requerido</DialogTitle>
          </div>
          <DialogDescription className="text-amber-700">
            {description || `Para ${action}, necesitas tener una cuenta y estar autenticado.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Alert className="border-blue-200 bg-blue-50">
            <AlertDescription className="text-blue-800">
              Es rápido y gratuito. Solo te tomará un minuto registrarte.
            </AlertDescription>
          </Alert>

          <div className="flex gap-3">
            <Button asChild className="flex-1">
              <Link href="/login">
                <User className="w-4 h-4 mr-2" />
                Iniciar Sesión
              </Link>
            </Button>
            <Button asChild className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
              <Link href="/register">
                Registrarse
              </Link>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Componente para botones que requieren autenticación
interface AuthRequiredButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  actionName?: string;
  actionDescription?: string;
  disabled?: boolean;
}

export function AuthRequiredButton({
  children,
  onClick,
  href,
  variant = "default",
  size = "default",
  className = "",
  actionName = "realizar esta acción",
  actionDescription,
  disabled = false,
  ...props
}: AuthRequiredButtonProps) {
  const { user } = useAuth()
  const [showModal, setShowModal] = React.useState(false)

  const handleClick = (e: React.MouseEvent) => {
    if (!user) {
      e.preventDefault()
      setShowModal(true)
      return
    }

    if (onClick) {
      onClick()
    }
  }

  if (href && user) {
    return (
      <Button
        asChild
        variant={variant}
        size={size}
        className={className}
        disabled={disabled}
        {...props}
      >
        <Link href={href}>{children}</Link>
      </Button>
    )
  }

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={handleClick}
        disabled={disabled}
        {...props}
      >
        {children}
      </Button>

      <RestrictedActionModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        action={actionName}
        description={actionDescription}
      />
    </>
  )
}

// Componente para indicadores de estado de autenticación
export function AuthStatusIndicator() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400"></div>
        <span>Verificando...</span>
      </div>
    )
  }

  if (user) {
    return (
      <div className="flex items-center gap-2 text-sm text-green-600">
        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
        <span>Autenticado</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 text-sm text-amber-600">
      <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
      <span>No autenticado</span>
    </div>
  )
}

// Hook personalizado para funciones que requieren autenticación
export function useAuthAction() {
  const { user } = useAuth()
  const [showModal, setShowModal] = React.useState(false)
  const [currentAction, setCurrentAction] = React.useState({ name: "", description: "" })

  const executeWithAuth = (action: () => void, actionName = "realizar esta acción", actionDescription?: string) => {
    if (!user) {
      setCurrentAction({ name: actionName, description: actionDescription || "" })
      setShowModal(true)
      return false
    }

    action()
    return true
  }

  const Modal = () => (
    <RestrictedActionModal
      isOpen={showModal}
      onClose={() => setShowModal(false)}
      action={currentAction.name}
      description={currentAction.description}
    />
  )

  return { executeWithAuth, AuthModal: Modal, isAuthenticated: !!user }
} 