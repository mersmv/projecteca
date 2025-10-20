"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { BookOpen, ArrowLeft, MessageSquare, Calendar, User, FileText, ImageIcon, Loader2, Send, Trash2, MoreHorizontal, Star } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { getProject, getProjectRatingStats, createOrUpdateRating, getCollaborators, type RatingStats } from "@/lib/projects"
import ImageCommentModal from "@/components/image-comment-modal"
import { getComments, addImageComment, deleteComment } from "@/lib/comments"
import { getProjectFiles } from "@/lib/storage"
import { createClient } from "@/lib/supabase"
import type { ProjectWithProfile } from "@/lib/projects"
import type { CommentWithProfile } from "@/lib/comments"
import CommentSystem from "@/components/comment-system"
import PublicHeader from "@/components/public-header" // Importar el nuevo header
import { useToast } from "@/components/ui/use-toast"

type ProjectFile = {
  id: string; name: string; url: string; type: string; size: number;
}

// Componente simple de rating inline
function SimpleRating({ projectId, projectOwnerId, collaboratorIds = [] }: { projectId: string; projectOwnerId: string; collaboratorIds?: string[] }) {
  const [ratingStats, setRatingStats] = useState<RatingStats>({
    average_rating: 0,
    total_ratings: 0,
    rating_distribution: { '5_star': 0, '4_star': 0, '3_star': 0, '2_star': 0, '1_star': 0 }
  })
  const [userRating, setUserRating] = useState<number>(0)
  const [hoveredStar, setHoveredStar] = useState<number>(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [user, setUser] = useState<any>(null)
  const { toast } = useToast()

  const isOwner = user && user.id === projectOwnerId
  const isCollaborator = user && collaboratorIds.includes(user.id)
  const canRate = user && !isOwner && !isCollaborator

  useEffect(() => {
    const loadData = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)

      const stats = await getProjectRatingStats(projectId)
      setRatingStats(stats)
    }
    loadData()
  }, [projectId])

  const handleStarClick = async (rating: number) => {
    if (!canRate || isSubmitting) return

    setIsSubmitting(true)
    try {
      const result = await createOrUpdateRating(projectId, rating)
      if (result.success) {
        setUserRating(rating)
        toast({ title: "¡Puntuación enviada!", description: `Has dado ${rating} estrella${rating > 1 ? 's' : ''} a este proyecto.` })
        // Recargar stats
        const stats = await getProjectRatingStats(projectId)
        setRatingStats(stats)
      } else {
        toast({ title: "Error", description: result.error || "No se pudo enviar la puntuación", variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error", description: "Ocurrió un error al enviar la puntuación", variant: "destructive" })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Promedio actual */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={`w-6 h-6 ${star <= ratingStats.average_rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
            />
          ))}
        </div>
        <span className="text-lg font-semibold">{ratingStats.average_rating}/5</span>
        <span className="text-sm text-gray-500">({ratingStats.total_ratings} valoraciones)</span>
      </div>

      {/* Puntuación del usuario */}
      {canRate && (
        <div className="pt-2 border-t">
          <p className="text-sm font-medium mb-2">Tu puntuación:</p>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-6 h-6 cursor-pointer transition-colors ${star <= (hoveredStar || userRating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300 hover:text-yellow-300'
                  } ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={() => handleStarClick(star)}
                onMouseEnter={() => !isSubmitting && setHoveredStar(star)}
                onMouseLeave={() => setHoveredStar(0)}
              />
            ))}
          </div>
          {isSubmitting && <p className="text-xs text-gray-500 mt-1">Enviando puntuación...</p>}
        </div>
      )}

      {/* Mensajes informativos */}
      {!user && (
        <p className="text-sm text-gray-500 pt-2 border-t">
          <a href="/login" className="text-blue-600 hover:underline">Inicia sesión</a> para puntuar este proyecto
        </p>
      )}

      {user && isOwner && (
        <p className="text-sm text-gray-500 pt-2 border-t">No puedes puntuar tu propio proyecto</p>
      )}

      {user && isCollaborator && !isOwner && (
        <p className="text-sm text-gray-500 pt-2 border-t">Los colaboradores no pueden puntuar este proyecto</p>
      )}
    </div>
  )
}

export default function ProyectoPublicoPage({ params }: { params: { id: string } }) {
  const [activeImage, setActiveImage] = useState(0)
  const [selectedImage, setSelectedImage] = useState<{ url: string; index: number } | null>(null)
  const [project, setProject] = useState<ProjectWithProfile | null>(null)
  const [comments, setComments] = useState<CommentWithProfile[]>([])
  const [projectFiles, setProjectFiles] = useState<ProjectFile[]>([])
  const [loading, setLoading] = useState(true)
  const [commentsLoading, setCommentsLoading] = useState(true)
  const [filesLoading, setFilesLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [collaboratorIds, setCollaboratorIds] = useState<string[]>([])

  // Estados para comentarios de imágenes
  const [user, setUser] = useState<any>(null)
  const [showImageComment, setShowImageComment] = useState(false)
  const [imageComment, setImageComment] = useState("")
  const [submittingImageComment, setSubmittingImageComment] = useState(false)

  // Filtros de datos
  const imageFiles = projectFiles.filter(file => file.type.startsWith('image/'))
  const documentFiles = projectFiles.filter(file => !file.type.startsWith('image/'))

  // Los comentarios de imagen sin un índice específico se mostrarán como comentarios generales.
  const generalComments = comments.filter(c => c.type === 'general' || (c.type === 'image_annotation' && c.image_index === null))

  // Comentarios específicos para la imagen activa.
  const currentImageComments = comments.filter(comment =>
    comment.type === 'image_annotation' && typeof comment.image_index === 'number' && comment.image_index === activeImage
  )

  useEffect(() => {
    async function loadInitialData() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)

      try {
        setLoading(true)
        const projectData = await getProject(params.id)
        if (!projectData || !projectData.is_public) {
          setError("Proyecto no encontrado o no es público");
          return
        }
        setProject(projectData as unknown as ProjectWithProfile)
      } catch (err) {
        setError("Error al cargar el proyecto")
      } finally {
        setLoading(false)
      }

      try {
        setCommentsLoading(true)
        const commentsData = await getComments(params.id)
        setComments(commentsData || [])
      } catch (err) {
        console.error("Error loading comments:", err)
      } finally {
        setCommentsLoading(false)
      }

      try {
        setFilesLoading(true)
        const filesData = await getProjectFiles(params.id)
        setProjectFiles(filesData || [])
      } catch (err) {
        console.error("Error loading project files:", err)
      } finally {
        setFilesLoading(false)
      }

      // Cargar colaboradores
      try {
        const collaboratorsData = await getCollaborators(params.id)
        setCollaboratorIds(collaboratorsData.map(c => c.id))
      } catch (err) {
        console.error("Error loading collaborators:", err)
      }
    }
    loadInitialData()
  }, [params.id])

  useEffect(() => {
    setShowImageComment(false)
    setImageComment("")
  }, [activeImage])

  // Manejador para CommentSystem (comentarios generales)
  const handleCommentAdded = (newComment: CommentWithProfile) => {
    setComments(prev => [...prev, newComment])
  }

  const handleCommentDeleted = (commentId: string) => {
    setComments(prev => prev.filter(c => c.id !== commentId))
  }

  // Función específica para eliminar comentarios de imagen
  const handleDeleteImageComment = async (commentId: string) => {
    try {
      await deleteComment(commentId)
      setComments(prev => prev.filter(c => c.id !== commentId))
    } catch (error) {
      console.error("Failed to delete image comment:", error)
    }
  }

  // Manejador para comentarios de imágenes
  const handleSubmitImageComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!imageComment.trim() || !user) return

    setSubmittingImageComment(true)
    try {
      const newCommentData = await addImageComment(params.id, imageComment.trim(), activeImage)
      const commentWithProfile: CommentWithProfile = {
        ...newCommentData,
        profiles: {
          full_name: user.user_metadata.full_name,
          avatar_url: user.user_metadata.avatar_url,
          role: user.user_metadata.role
        }
      }
      setComments(prev => [...prev, commentWithProfile])
      setImageComment("")
      setShowImageComment(false)
    } catch (err) {
      console.error("Error adding image comment:", err)
    } finally {
      setSubmittingImageComment(false)
    }
  }

  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  const getRoleLabel = (role: string | null | undefined) => ({ teacher: 'Profesor', admin: 'Administrador', student: 'Estudiante' }[role || ''] || 'Usuario')
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024, sizes = ["Bytes", "KB", "MB", "GB"], i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <PublicHeader />
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="ml-2">Cargando proyecto...</span>
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <PublicHeader />
        <h2 className="text-2xl font-bold text-red-600">Error</h2>
        <p className="text-gray-600">{error || "Proyecto no encontrado"}</p>
        <Button asChild className="mt-4">
          <Link href="/proyectos-publicos">Volver a Proyectos Públicos</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <PublicHeader />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Información básica del proyecto */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">{project.title}</h1>
            <div className="flex items-center gap-4 mt-2 text-gray-600">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4" />
                <span>Por {project.profiles?.full_name || "Usuario"}</span>
              </div>

            </div>
          </div>
          <Badge
            variant={project.status === "completed" ? "default" : "secondary"}
            className={
              project.status === "completed" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"
            }
          >
            {project.status === "completed" ? "Finalizado" : "En curso"}
          </Badge>
        </div>

        {/* Detalles, descripción y fechas */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Detalles del Proyecto</CardTitle>
                <CardDescription className="flex items-center gap-4 mt-2">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>Creado el {project.created_at ? new Date(project.created_at).toLocaleDateString() : 'No disponible'}</span>
                  </div>
                  <span>•</span>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>Actualizado el {project.updated_at ? new Date(project.updated_at).toLocaleDateString() : 'No disponible'}</span>
                  </div>
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={project.profiles?.avatar_url || "/placeholder.svg"} alt={project.profiles?.full_name || "Usuario"} />
                  <AvatarFallback>{project.profiles?.full_name?.charAt(0) || "U"}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium">{project.profiles?.full_name || "Usuario"}</p>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="leading-relaxed">{project.description}</p>
          </CardContent>
        </Card>

        {/* Sistema de Puntuación Simple */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
              Valoración del Proyecto
            </CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleRating
              projectId={params.id}
              projectOwnerId={project.user_id}
              collaboratorIds={collaboratorIds}
            />
          </CardContent>
        </Card>

        <Card className="mt-8">
          <Tabs defaultValue="imagenes" className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-6">
              <TabsTrigger value="imagenes"><ImageIcon className="w-4 h-4 mr-2" />Imágenes ({imageFiles.length})</TabsTrigger>
              <TabsTrigger value="archivos"><FileText className="w-4 h-4 mr-2" />Archivos ({documentFiles.length})</TabsTrigger>
              <TabsTrigger value="comentarios"><MessageSquare className="w-4 h-4 mr-2" />Comentarios ({generalComments.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="imagenes" className="p-4">
              {filesLoading ? <p>Cargando imágenes...</p> : imageFiles.length === 0 ? <p>No hay imágenes.</p> : (
                <div className="grid grid-cols-1 gap-6">
                  {/* Visor de imagen */}
                  <div className="bg-white p-4 rounded-lg border">
                    <div className="aspect-video relative mb-4 cursor-pointer" onClick={() => setSelectedImage({ url: imageFiles[activeImage].url, index: activeImage })}>
                      <Image src={imageFiles[activeImage].url} alt={`Imagen ${activeImage + 1}`} layout="fill" objectFit="contain" />

                      {/* Mostrar comentarios como puntos superpuestos */}
                      {currentImageComments.map((comment, index) => (
                        <div
                          key={comment.id}
                          className="absolute w-6 h-6 rounded-full flex items-center justify-center bg-red-500 text-white text-xs font-bold shadow-lg cursor-pointer hover:scale-110 transition-transform -translate-x-1/2 -translate-y-1/2"
                          style={{ left: `${comment.position_x}%`, top: `${comment.position_y}%` }}
                          title={`${comment.profiles?.full_name}: ${comment.content}`}
                        >
                          {index + 1}
                        </div>
                      ))}
                    </div>
                    {imageFiles.length > 1 && (
                      <div className="flex justify-center gap-2">
                        {imageFiles.map((_, index) => <button key={index} onClick={() => setActiveImage(index)} className={`h-2 w-8 rounded-full ${activeImage === index ? 'bg-blue-600' : 'bg-gray-300'}`}></button>)}
                      </div>
                    )}
                  </div>

                  {/* Comentarios de la imagen */}
                  <div className="space-y-4">
                    <h3 className="font-bold">Comentarios en esta imagen ({currentImageComments.length})</h3>
                    {user && <Button variant="outline" onClick={() => setShowImageComment(!showImageComment)}>Añadir Comentario</Button>}

                    {showImageComment && user && (
                      <form onSubmit={handleSubmitImageComment} className="space-y-2 pt-2">
                        <Textarea placeholder="Escribe tu comentario sobre esta imagen..." value={imageComment} onChange={e => setImageComment(e.target.value)} disabled={submittingImageComment} />
                        <Button type="submit" disabled={!imageComment.trim() || submittingImageComment}>
                          {submittingImageComment ? 'Enviando...' : 'Comentar en Imagen'}
                        </Button>
                      </form>
                    )}

                    <div className="space-y-3 pt-4">
                      {currentImageComments.map(c => (
                        <div key={c.id} className="flex items-start gap-3 text-sm border-t pt-3">
                          <Avatar className="h-8 w-8"><AvatarImage src={c.profiles?.avatar_url || ''} /><AvatarFallback>{c.profiles?.full_name?.charAt(0)}</AvatarFallback></Avatar>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <p><strong>{c.profiles?.full_name || 'Usuario'}</strong> <span className="text-gray-500 text-xs">{c.created_at ? formatDate(c.created_at) : 'No disponible'}</span></p>
                              {user?.id === c.user_id && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                      <MoreHorizontal className="h-3 w-3" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent>
                                    <DropdownMenuItem onClick={() => handleDeleteImageComment(c.id)} className="text-red-500">
                                      <Trash2 className="h-3 w-3 mr-2" />
                                      Eliminar
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </div>
                            <p>{c.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="archivos" className="p-4">
              {filesLoading ? <p>Cargando archivos...</p> : documentFiles.length === 0 ? <p>No hay otros archivos.</p> : (
                <div className="grid gap-4">{documentFiles.map((file, index) => (
                  <Card key={file.id}><CardContent className="p-4 flex justify-between items-center">
                    <div>{file.name}</div>
                    <Button
                      asChild
                      variant="outline"
                    >
                      <Link
                        href={{
                          pathname: `/proyectos-publicos/${params.id}/pdf/${index}`,
                          query: { fileUrl: file.url, fileName: file.name },
                        }}
                      >
                        Ver Archivo
                      </Link>
                    </Button>
                  </CardContent></Card>
                ))}</div>
              )}
            </TabsContent>

            <TabsContent value="comentarios" className="p-4">
              <CommentSystem
                projectId={params.id}
                comments={generalComments}
                onAddComment={handleCommentAdded}
                onDeleteComment={handleCommentDeleted}
              />
            </TabsContent>
          </Tabs>
        </Card>
        {/* Modal de anotaciones por puntos */}
        {selectedImage && (
          <ImageCommentModal
            imageUrl={selectedImage.url}
            projectId={params.id}
            imageIndex={selectedImage.index}
            onClose={() => setSelectedImage(null)}
            onCommentAdded={handleCommentAdded}
            onCommentDeleted={handleCommentDeleted}
          />
        )}
      </main>
    </div>
  )
}
