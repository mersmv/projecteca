"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

import { Badge } from "@/components/ui/badge"
import { Search, Plus, Loader2, AlertCircle, Users } from "lucide-react"
import DashboardLayout from "@/components/dashboard-layout"
import { useAuth } from "@/hooks/use-auth"
import { getProjectsForUser, getPublicProjects } from "@/lib/projects"
import type { ProjectWithProfile, PublicProject } from "@/lib/projects"
import StatusBadge from "@/components/status-badge"
import { LoadingState, ErrorState, EmptyState } from "@/components/states"

// Usar ProjectWithProfile que ya tiene la estructura correcta
type Project = ProjectWithProfile & {
  isOwner?: boolean
}

// Tipo unificado para manejar ambos tipos de proyectos
type UnifiedProject = {
  id: string
  title: string
  description: string
  status: string
  created_at: string
  updated_at: string
  is_public?: boolean
  isOwner?: boolean
  user_id?: string
  profiles?: {
    full_name?: string
  }
}

export default function ProyectosPage() {
  const { user, loading: authLoading } = useAuth()
  const [searchTerm, setSearchTerm] = useState("")
  const [projects, setProjects] = useState<UnifiedProject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isPublicView, setIsPublicView] = useState(false)

  useEffect(() => {
    const loadProjects = async () => {
      if (authLoading) return

      try {
        setLoading(true)
        setError(null)

        if (user) {
          // Usuario autenticado: cargar sus proyectos
          setIsPublicView(false)
          const userProjects = await getProjectsForUser(user.id)

          // Marcar si el usuario es el dueño de cada proyecto
          const allProjects: UnifiedProject[] = userProjects.map((project: Project) => ({
            id: project.id,
            title: project.title,
            description: project.description,
            status: project.status || 'draft',
            created_at: project.created_at || new Date().toISOString(),
            updated_at: project.updated_at || new Date().toISOString(),
            is_public: project.is_public ?? undefined,
            user_id: project.user_id,
            profiles: project.profiles ? { full_name: project.profiles.full_name ?? undefined } : undefined,
            isOwner: project.user_id === user.id
          }))

          setProjects(allProjects)
        } else {
          // Usuario no autenticado: cargar proyectos públicos
          setIsPublicView(true)
          const publicProjects = await getPublicProjects()

          // Convertir proyectos públicos al formato unificado
          const convertedProjects: UnifiedProject[] = publicProjects.map((project: PublicProject) => ({
            id: project.id,
            title: project.titulo,
            description: project.descripcion,
            status: project.estado === 'Completado' ? 'completed' : 'in_progress',
            created_at: new Date(project.fechaPublicacion).toISOString(),
            updated_at: new Date(project.fechaPublicacion).toISOString(),
            is_public: true,
            isOwner: false,
            profiles: {
              full_name: project.autor
            }
          }))

          setProjects(convertedProjects)
        }
      } catch (err) {
        console.error("Error cargando proyectos:", err)
        setError("Error al cargar los proyectos. Por favor, intenta de nuevo.")
      } finally {
        setLoading(false)
      }
    }

    loadProjects()
  }, [user, authLoading])

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-100 text-green-800">Completado</Badge>
      case "in_progress":
        return <Badge className="bg-yellow-100 text-yellow-800">En Progreso</Badge>
      default:
        return <Badge className="bg-gray-100 text-gray-800">Borrador</Badge>
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const filteredProjects = projects.filter((project) => {
    const matchesSearch = project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.description.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesSearch
  })

  if (authLoading) {
    return (
      <DashboardLayout>
        <LoadingState message="Cargando..." />
      </DashboardLayout>
    )
  }

  // Eliminar la condición que impedía ver proyectos sin autenticación
  // Ahora se muestran proyectos públicos cuando no hay usuario

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">
              {isPublicView ? "Proyectos Públicos" : "Mis Proyectos"}
            </h1>
            <p className="text-gray-600">
              {isPublicView
                ? "Explora proyectos académicos compartidos por la comunidad"
                : "Gestiona tus proyectos académicos"
              }
            </p>
            {isPublicView && (
              <div className="mt-2">
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  Vista Pública
                </Badge>
                <span className="ml-2 text-sm text-gray-500">
                  <Link href="/login" className="text-blue-600 hover:underline">
                    Inicia sesión
                  </Link> para ver tus proyectos
                </span>
              </div>
            )}
          </div>
          {user && (
            <Button asChild>
              <Link href="/proyectos/nuevo">
                <Plus className="h-4 w-4 mr-2" />
                Nuevo Proyecto
              </Link>
            </Button>
          )}
        </div>

        {/* Estado de carga */}
        {loading && (
          <LoadingState message="Cargando proyectos..." />
        )}

        {/* Estado de error */}
        {error && !loading && (
          <ErrorState message={error} onRetry={() => window.location.reload()} />
        )}

        {/* Contenido principal */}
        {!loading && !error && (
          <>
            <Card>
              <CardContent className="pt-6">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Buscar proyectos..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Mostrando {filteredProjects.length} de {projects.length} proyectos
              </p>
            </div>

            {filteredProjects.length === 0 && projects.length > 0 ? (
              <EmptyState
                title="No hay coincidencias"
                description="No se encontraron proyectos que coincidan con tu búsqueda."
                action={(
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchTerm("")
                    }}
                  >
                    Limpiar filtros
                  </Button>
                )}
              />
            ) : projects.length === 0 ? (
              <EmptyState
                title={isPublicView ? "No hay proyectos públicos disponibles" : "Aún no tienes proyectos"}
                description={isPublicView
                  ? "No se encontraron proyectos públicos en este momento."
                  : "Crea tu primer proyecto para empezar."
                }
                action={!isPublicView ? (
                  <Button asChild>
                    <Link href="/proyectos/nuevo">
                      <Plus className="h-4 w-4 mr-2" />
                      Crear Proyecto
                    </Link>
                  </Button>
                ) : undefined}
              />
            ) : (
              <div className="grid gap-4">
                {filteredProjects.map((project) => (
                  <Card key={project.id} className="hover:shadow-md transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-3">
                            <CardTitle className="text-xl">{project.title}</CardTitle>
                            {!project.isOwner && (
                              <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                                <Users className="w-3 h-3 mr-1" />
                                Colaborador
                              </Badge>
                            )}
                            {project.is_public && (
                              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                Público
                              </Badge>
                            )}
                          </div>

                          <div className="text-xs text-gray-500">
                            Creado: {formatDate(project.created_at)} • Actualizado: {formatDate(project.updated_at)}
                            {project.profiles?.full_name && (isPublicView || !project.isOwner) && (
                              <> • Por {project.profiles.full_name}</>
                            )}
                          </div>
                        </div>
                        <StatusBadge status={project.status} />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-700 mb-4">{project.description}</p>
                      <div className="flex gap-2">
                        <Button asChild>
                          <Link href={isPublicView ? `/proyectos-publicos/${project.id}` : `/proyectos/${project.id}`}>
                            Ver Proyecto
                          </Link>
                        </Button>
                        {user && project.isOwner && (
                          <Button variant="outline" asChild>
                            <Link href={`/proyectos/${project.id}?edit=true`}>Editar</Link>
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
