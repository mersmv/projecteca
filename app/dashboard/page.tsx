"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react"
import DashboardLayout from "@/components/dashboard-layout"
import { useAuth } from "@/hooks/use-auth"
import { getUserStats, getUserRecentProjects } from "@/lib/projects"
import StatusBadge from "@/components/status-badge"
import { LoadingState, ErrorState } from "@/components/states"

interface UserStats {
  totalProjects: number
  activeProjects: number
  recentCommentsCount: number
  projectsThisMonth: number
}

interface RecentProject {
  id: string
  title: string
  subject: string
  status: "in_progress" | "completed"
  updated_at: string
  isOwner: boolean
  filesCount: number
  commentsCount: number
  profiles: {
    full_name: string | null
    avatar_url: string | null
  } | null
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth()
  const searchParams = useSearchParams()
  const [stats, setStats] = useState<UserStats>({
    totalProjects: 0,
    activeProjects: 0,
    recentCommentsCount: 0,
    projectsThisMonth: 0
  })
  const [recentProjects, setRecentProjects] = useState<RecentProject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showConfirmationMessage, setShowConfirmationMessage] = useState(false)

  // Detectar si viene del proceso de confirmación de email
  useEffect(() => {
    if (searchParams.get('success') === 'email_confirmed') {
      setShowConfirmationMessage(true)
      // Ocultar el mensaje después de 8 segundos
      const timer = setTimeout(() => {
        setShowConfirmationMessage(false)
      }, 8000)
      return () => clearTimeout(timer)
    }
  }, [searchParams])

  useEffect(() => {
    const loadDashboardData = async () => {
      if (authLoading || !user) {
        return
      }

      try {
        setLoading(true)
        setError(null)

        const [userStats, userRecentProjects] = await Promise.all([
          getUserStats(user.id),
          getUserRecentProjects(user.id, 3)
        ])

        setStats(userStats)
        setRecentProjects(userRecentProjects)
      } catch (err: any) {
        console.error("Error al cargar los datos del dashboard:", err)
        setError(`Error al cargar los datos del dashboard: ${err.message}`)
      } finally {
        setLoading(false)
      }
    }

    loadDashboardData()
  }, [user, authLoading])

  const formatLastUpdate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays === 1) return "hace 1 día"
    if (diffDays < 7) return `hace ${diffDays} días`
    if (diffDays < 30) return `hace ${Math.ceil(diffDays / 7)} semana${Math.ceil(diffDays / 7) > 1 ? 's' : ''}`
    return `hace ${Math.ceil(diffDays / 30)} mes${Math.ceil(diffDays / 30) > 1 ? 'es' : ''}`
  }

  if (authLoading || loading) {
    return (
      <DashboardLayout>
        <LoadingState message="Cargando datos del dashboard..." />
      </DashboardLayout>
    )
  }

  if (!user) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
            <p className="text-lg text-gray-600">No estás autenticado</p>
            <Button asChild className="mt-4">
              <Link href="/login">Iniciar Sesión</Link>
            </Button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Bienvenido, {user.user_metadata?.full_name || user.email}</h1>
          <p className="text-gray-600">Aquí tienes un resumen de tu actividad reciente.</p>
        </div>

        {/* Mensaje de confirmación de email */}
        {showConfirmationMessage && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              <strong>¡Bienvenido a ProyecTeca!</strong> Tu email ha sido confirmado exitosamente.
              Ya puedes comenzar a subir y gestionar tus proyectos académicos.
            </AlertDescription>
          </Alert>
        )}

        {/* Estado de carga */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <span className="ml-2 text-gray-600">Cargando datos del dashboard...</span>
          </div>
        )}

        {/* Estado de error */}
        {error && !loading && (
          <ErrorState message={error} onRetry={() => window.location.reload()} />
        )}

        {/* Contenido principal */}
        {!loading && !error && (
          <>
            {/* Estadísticas principales */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Total Proyectos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalProjects}</div>
                  <p className="text-xs text-muted-foreground">
                    +{stats.projectsThisMonth} este mes
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Proyectos Activos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.activeProjects}</div>
                  <p className="text-xs text-muted-foreground">En progreso</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Comentarios Recientes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.recentCommentsCount}</div>
                  <p className="text-xs text-muted-foreground">Esta semana</p>
                </CardContent>
              </Card>
            </div>

            {/* Proyectos Recientes */}
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Proyectos Recientes</h2>
              <Button variant="outline" size="sm" asChild>
                <Link href="/proyectos">Ver todos</Link>
              </Button>
            </div>

            {recentProjects.length === 0 ? (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <p className="text-gray-500 text-lg mb-4">
                      No tienes proyectos recientes
                    </p>
                    <Button asChild>
                      <Link href="/proyectos/nuevo">Crear tu primer proyecto</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) :
              <div className="space-y-4">
                {recentProjects.map((project) => (
                  <Card key={project.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle>{project.title}</CardTitle>
                          <CardDescription>Proyecto académico</CardDescription>
                        </div>
                        <StatusBadge status={project.status} />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex justify-between items-center text-sm text-gray-500">
                        <span>Actualizado {formatLastUpdate(project.updated_at)}</span>
                        <div className="flex items-center gap-4">
                          <span>{project.filesCount} Archivos</span>
                          <span>{project.commentsCount} Comentarios</span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter>
                      <Button asChild className="w-full">
                        <Link href={`/proyectos/${project.id}`}>Ver Proyecto</Link>
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            }
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
