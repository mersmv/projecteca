"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ArrowLeft, Download, Eye, MessageSquare, ImageIcon, FileText, Upload, Plus, Loader2, X, Trash2, MoreHorizontal } from "lucide-react"
import Link from "next/link"
import DashboardLayout from "@/components/dashboard-layout"
import ImageCommentModal from "@/components/image-comment-modal"
import FileUpload from "@/components/file-upload"
import ProjectCoverUpload from "@/components/project-cover-upload"
import CommentSystem from "@/components/comment-system"
import { getProject, getCollaborators, addCollaborator, removeCollaborator, updateProject } from "@/lib/projects"
import { getProjectFiles, deleteFile, type UploadedFile } from "@/lib/storage"
import { getComments, createComment } from "@/lib/comments"
import type { ProjectWithProfile } from "@/lib/projects"
import type { CommentWithProfile } from "@/lib/comments"
import { useAuth } from "@/hooks/use-auth"
import { Input } from "@/components/ui/input"
import { useToast } from "@/components/ui/use-toast"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { CollaboratorProfile } from "@/lib/projects"

interface ProjectFile {
  id: string
  name: string
  url: string
  type: string
  size: number
}

export default function ProjectDetailPage() {
  const params = useParams()
  const projectId = params.id as string
  const [activeTab, setActiveTab] = useState("images")
  const [selectedImage, setSelectedImage] = useState<{ url: string; index: number } | null>(null)

  const [project, setProject] = useState<ProjectWithProfile | null>(null)
  const [projectFiles, setProjectFiles] = useState<ProjectFile[]>([])
  const [comments, setComments] = useState<CommentWithProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [filesLoading, setFilesLoading] = useState(true)
  const [commentsLoading, setCommentsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()
  const { toast } = useToast()
  const [collaborators, setCollaborators] = useState<CollaboratorProfile[]>([])
  const [inviteEmail, setInviteEmail] = useState("")
  const [isInviting, setIsInviting] = useState(false)
  const [coverUrl, setCoverUrl] = useState<string | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [emailValidation, setEmailValidation] = useState<{ isValid: boolean, message: string } | null>(null)

  const handleUploadSuccess = (updatedProject: ProjectWithProfile | null) => {
    if (updatedProject) {
      setProject(updatedProject)
      setCoverUrl(updatedProject.cover_image_url || null)
    } else {
      // Si se elimina la portada, recargamos para obtener el estado `null`
      loadProjectData()
    }
  }

  const loadProjectData = async () => {
    try {
      // Unificar toda la carga de datos en una sola función
      setLoading(true)
      setFilesLoading(true)
      setCommentsLoading(true)

      const [projectData, filesData, commentsData, collaboratorData] = await Promise.all([
        getProject(projectId),
        getProjectFiles(projectId),
        getComments(projectId),
        getCollaborators(projectId)
      ])

      if (!projectData) {
        setError("Proyecto no encontrado")
        setLoading(false)
        return
      }

      console.log("Datos del proyecto recibidos:", projectData)
      setProject(projectData as unknown as ProjectWithProfile)
      setCoverUrl(projectData.cover_image_url || null)
      setProjectFiles(filesData || [])
      setComments(commentsData)
      setCollaborators(collaboratorData)

    } catch (err) {
      console.error("Error loading project data:", err)
      setError("Error al cargar los datos del proyecto")
    } finally {
      setLoading(false)
      setFilesLoading(false)
      setCommentsLoading(false)
    }
  }

  // Separar archivos por tipo
  const imageFiles = projectFiles.filter(file => file.type.startsWith('image/'))
  const documentFiles = projectFiles.filter(file => !file.type.startsWith('image/'))

  useEffect(() => {
    loadProjectData()
  }, [projectId])

  useEffect(() => {
    const loadCollaborators = async () => {
      if (!projectId) return
      try {
        const collaboratorData = await getCollaborators(projectId)
        setCollaborators(collaboratorData)
      } catch (error) {
        console.error("Error loading collaborators:", error)
      }
    }

    loadCollaborators()
  }, [projectId])

  const handleFilesUploaded = async (files: UploadedFile[]) => {
    // Convertir archivos subidos al formato ProjectFile
    const newFiles: ProjectFile[] = files.map((f) => ({
      id: f.id,
      name: f.name,
      url: f.url,
      type: f.type,
      size: f.size,
    }))

    // Agregar inmediatamente los nuevos archivos al estado
    setProjectFiles((prev) => [...prev, ...newFiles])
    setShowUpload(false)

    // Recargar todos los archivos desde la base de datos para asegurar sincronización
    try {
      const filesData = await getProjectFiles(projectId)
      setProjectFiles(filesData || [])
      console.log("✅ Archivos recargados después de subida:", filesData?.length || 0)
    } catch (err) {
      console.error("❌ Error recargando archivos:", err)
    }
  }

  const handleCommentAdded = (newComment: CommentWithProfile) => {
    setComments((prevComments) => [...prevComments, newComment])
  }

  const handleCommentDeleted = (commentId: string) => {
    setComments((prevComments) => prevComments.filter(c => c.id !== commentId))
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-100 text-green-800">Completado</Badge>
      case "in_progress":
        return <Badge className="bg-blue-100 text-blue-800">En Progreso</Badge>
      default:
        return <Badge variant="outline">Borrador</Badge>
    }
  }

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!email.trim()) {
      setEmailValidation({ isValid: false, message: "Ingresa un email" })
      return false
    }
    if (!emailRegex.test(email.trim())) {
      setEmailValidation({ isValid: false, message: "Formato de email inválido" })
      return false
    }
    setEmailValidation({ isValid: true, message: "" })
    return true
  }

  const handleAddCollaborator = async () => {
    if (!inviteEmail.trim()) return

    // Limpiar errores previos
    setInviteError(null)
    setEmailValidation(null)

    // Validar email
    if (!validateEmail(inviteEmail)) {
      return
    }

    console.log("🔄 [Frontend] Iniciando invitación de colaborador:", {
      projectId,
      inviteEmail,
      projectTitle: project?.title,
      isNewProject: !project?.created_at || new Date(project.created_at).getTime() > Date.now() - 5 * 60 * 1000 // Creado en los últimos 5 minutos
    })

    setIsInviting(true)
    try {
      await addCollaborator(projectId, inviteEmail.trim())
      console.log("✅ [Frontend] Colaborador añadido exitosamente")
      toast({ title: "Colaborador añadido", description: `Se ha invitado a ${inviteEmail} al proyecto.` })
      setInviteEmail("")
      setInviteError(null)
      setEmailValidation(null)
      // Recargar la lista de colaboradores
      const collaboratorData = await getCollaborators(projectId)
      setCollaborators(collaboratorData)
    } catch (error: any) {
      console.error("❌ [Frontend] Error al invitar colaborador:", error)

      // Determinar el tipo de error para mostrar mensaje específico
      let errorMessage = error.message || "No se pudo añadir al colaborador."

      if (error.message?.includes("No se encontró un usuario con")) {
        errorMessage = `No existe un usuario registrado con el email: ${inviteEmail.trim()}`
      } else if (error.message?.includes("ya ha sido invitado")) {
        errorMessage = "Este usuario ya ha sido invitado al proyecto"
      } else if (error.message?.includes("propietario del proyecto")) {
        errorMessage = "Solo el propietario puede invitar colaboradores"
      }

      setInviteError(errorMessage)

      toast({
        title: "Error al invitar",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsInviting(false)
    }
  }

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setInviteEmail(value)
    setInviteError(null) // Limpiar error al escribir

    if (value.trim()) {
      validateEmail(value)
    } else {
      setEmailValidation(null)
    }
  }

  const handleRemoveCollaborator = async (collaboratorId: string) => {
    try {
      await removeCollaborator(projectId, collaboratorId)
      toast({ title: "Colaborador eliminado" })
      setCollaborators(prev => prev.filter(c => c.id !== collaboratorId))
    } catch (error) {
      toast({ title: "Error al eliminar", variant: "destructive" })
    }
  }

  const handleToggleStatus = async () => {
    if (!project || !user || project.user_id !== user.id) return

    try {
      setIsUpdatingStatus(true)
      const newStatus = project.status === 'completed' ? 'in_progress' : 'completed'

      const updatedProject = await updateProject(projectId, { status: newStatus })
      // Mantener los datos de profiles del proyecto actual
      setProject({ ...project, ...updatedProject } as ProjectWithProfile)

      const statusText = newStatus === 'completed' ? 'completado y hecho público' : 'marcado como en progreso'
      toast({
        title: "Estado actualizado",
        description: `El proyecto ha sido ${statusText}.`
      })
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar el estado del proyecto.",
        variant: "destructive",
      })
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const handleDeleteFile = async (fileId: string, fileName: string) => {
    try {
      const success = await deleteFile(fileId)
      if (success) {
        toast({ title: "Archivo eliminado", description: `${fileName} ha sido eliminado correctamente.` })
        // Actualizar la lista de archivos
        setProjectFiles(prev => prev.filter(f => f.id !== fileId))
        // También actualizar los comentarios para eliminar los de este archivo si era una imagen
        const fileIndex = projectFiles.findIndex(f => f.id === fileId)
        if (fileIndex !== -1) {
          setComments(prev => prev.filter(c => !(c.type === 'image_annotation' && c.image_index === fileIndex)))
        }
      } else {
        toast({ title: "Error al eliminar", description: "No se pudo eliminar el archivo.", variant: "destructive" })
      }
    } catch (error) {
      console.error("Error deleting file:", error)
      toast({ title: "Error al eliminar", description: "Ocurrió un error al eliminar el archivo.", variant: "destructive" })
    }
  }

  const isOwner = project?.user_id === user?.id
  const isCollaborator = collaborators.some(c => c.id === user?.id)
  const canEditProject = isOwner || isCollaborator

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin" />
          <span className="ml-2">Cargando proyecto...</span>
        </div>
      </DashboardLayout>
    )
  }

  if (error || !project) {
    return (
      <DashboardLayout>
        <div className="text-center py-8">
          <h2 className="text-2xl font-bold text-gray-900">Error</h2>
          <p className="text-gray-600">{error || "Proyecto no encontrado"}</p>
          <Button asChild className="mt-4">
            <Link href="/proyectos">Volver a Proyectos</Link>
          </Button>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/proyectos">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Volver
              </Link>
            </Button>
            <div>
              <h1 className="text-2xl font-bold">{project.title}</h1>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {getStatusBadge((project.status as string) || 'draft')}
            {user && project.user_id === user.id && (
              <Button
                onClick={handleToggleStatus}
                disabled={isUpdatingStatus}
                variant="outline"
                size="sm"
              >
                {isUpdatingStatus ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  project.status === 'completed' ? 'Marcar en progreso' : 'Marcar completado'
                )}
              </Button>
            )}

          </div>
        </div>

        {/* Detalles del proyecto */}
        <Card>
          <CardHeader>
            <CardTitle>Detalles del Proyecto</CardTitle>
            <CardDescription>{project.description}</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Portada */}
            <div className="mb-6">
              {canEditProject ? (
                <ProjectCoverUpload
                  currentCoverUrl={coverUrl}
                  projectId={projectId}
                  onUploadSuccess={handleUploadSuccess}
                />
              ) : (
                <div className="relative w-full h-48 rounded-lg overflow-hidden bg-gray-100">
                  {coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={coverUrl} alt="Portada del proyecto" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      Sin portada
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center space-x-6 text-sm text-gray-600">
              <div className="flex items-center space-x-2">
                <Avatar className="w-6 h-6">
                  <AvatarFallback className="text-xs">
                    {project.profiles?.full_name?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
                <span>{project.profiles?.full_name || "Usuario"}</span>
              </div>
              <div>Creado: {project.created_at ? new Date(project.created_at as string).toLocaleDateString() : 'No disponible'}</div>
              <div>Actualizado: {project.updated_at ? new Date(project.updated_at as string).toLocaleDateString() : 'No disponible'}</div>
            </div>
          </CardContent>
        </Card>




        {/* Sección de Colaboradores */}
        <Card>
          <CardHeader>
            <CardTitle>Colaboradores</CardTitle>
            <CardDescription>
              {project?.user_id === user?.id
                ? "Invita y gestiona quién puede ver y editar este proyecto."
                : "Miembros del equipo de este proyecto."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {project?.user_id === user?.id ? (
              <div className="mb-6">
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <Input
                      type="email"
                      placeholder="Email del colaborador"
                      value={inviteEmail}
                      onChange={handleEmailChange}
                      className={`max-w-xs ${emailValidation && !emailValidation.isValid ? 'border-red-500' :
                        inviteError ? 'border-red-500' : ''
                        }`}
                    />
                  </div>
                  <Button onClick={handleAddCollaborator} disabled={isInviting || !inviteEmail.trim()}>
                    {isInviting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Invitar"}
                  </Button>
                </div>

                {/* Mensajes de error debajo del input */}
                {emailValidation && !emailValidation.isValid && (
                  <p className="text-red-500 text-xs mt-2 max-w-xs">
                    {emailValidation.message}
                  </p>
                )}

                {inviteError && (
                  <p className="text-red-500 text-xs mt-2 max-w-xs">
                    {inviteError}
                  </p>
                )}

                {emailValidation && emailValidation.isValid && inviteEmail.trim() && (
                  <p className="text-green-600 text-xs mt-2 max-w-xs">
                    ✓ Email válido
                  </p>
                )}
              </div>
            ) : (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-blue-900">Solo el propietario puede invitar colaboradores</h4>
                    <p className="text-sm text-blue-700 mt-1">
                      Como colaborador, puedes ver y trabajar en este proyecto, pero solo el propietario puede invitar nuevos miembros al equipo.
                    </p>
                  </div>
                </div>
              </div>
            )}
            <div className="space-y-4">
              {collaborators.map((c) => (
                <div key={c.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar>
                      <AvatarImage src={c.avatar_url || "/placeholder-user.jpg"} />
                      <AvatarFallback>{c.full_name?.[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{c.full_name}</p>
                      <p className="text-sm text-gray-500">{c.email}</p>
                    </div>
                  </div>
                  {isOwner && user?.id !== c.id && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleRemoveCollaborator(c.id)}
                    >
                      Eliminar
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Pestañas de Archivos y Comentarios */}
        <Tabs defaultValue="files" className="w-full">
          <TabsList>
            <TabsTrigger value="files">Archivos</TabsTrigger>
            <TabsTrigger value="comments">Comentarios Generales</TabsTrigger>
          </TabsList>

          <TabsContent value="files">
            <Card>
              <CardContent className="p-0">
                <Tabs defaultValue="images" className="w-full" onValueChange={setActiveTab}>
                  <TabsList className="p-4">
                    <TabsTrigger value="images">
                      <ImageIcon className="w-4 h-4 mr-2" />
                      Imágenes ({imageFiles.length})
                    </TabsTrigger>
                    <TabsTrigger value="documents">
                      <FileText className="w-4 h-4 mr-2" />
                      Documentos ({documentFiles.length})
                    </TabsTrigger>
                  </TabsList>

                  {/* Contenido Imágenes */}
                  <TabsContent value="images" className="p-6">
                    {filesLoading ? (
                      <div className="col-span-full flex justify-center items-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin" /> <span className="ml-2">Cargando imágenes...</span>
                      </div>
                    ) : imageFiles.length > 0 ? (
                      <div className="space-y-8">
                        {/* Galería de imágenes mejorada */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                          {imageFiles.map((file, index) => {
                            const imageCommentCount = comments.filter(c => c.type === 'image_annotation' && c.image_index === index).length;

                            return (
                              <Card key={file.id} className="group overflow-hidden hover:shadow-lg transition-all duration-300 border-0 shadow-md">
                                <div className="relative">
                                  {/* Contador de comentarios */}
                                  {imageCommentCount > 0 && (
                                    <Badge variant="destructive" className="absolute top-3 right-3 z-10 flex items-center gap-1 shadow-lg">
                                      <MessageSquare className="h-3 w-3" />
                                      {imageCommentCount}
                                    </Badge>
                                  )}

                                  {/* Botón de editar */}
                                  {canEditProject && (
                                    <div className="absolute top-3 left-3 z-20">
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button
                                            variant="secondary"
                                            size="sm"
                                            className="h-8 w-8 p-0 bg-white/95 hover:bg-white shadow-lg border opacity-90 hover:opacity-100 transition-all"
                                          >
                                            <MoreHorizontal className="h-4 w-4 text-gray-700" />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="start">
                                          <DropdownMenuItem onClick={() => handleDeleteFile(file.id, file.name)} className="text-red-600 focus:text-red-600">
                                            <Trash2 className="h-4 w-4 mr-2" />
                                            Eliminar imagen
                                          </DropdownMenuItem>
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    </div>
                                  )}

                                  {/* Imagen principal */}
                                  <div
                                    className="relative cursor-pointer group-hover:scale-105 transition-transform duration-300"
                                    onClick={() => setSelectedImage({ url: file.url, index })}
                                  >
                                    <img
                                      src={file.url}
                                      alt={file.name}
                                      className="w-full h-56 object-cover"
                                    />
                                    {/* Overlay de hover */}
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-center justify-center">
                                      <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                        <Button variant="secondary" size="lg" className="bg-white/90 hover:bg-white shadow-lg">
                                          <Eye className="w-5 h-5 mr-2" />
                                          Ver imagen
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Información de la imagen */}
                                <CardContent className="p-4">
                                  <h4 className="font-medium text-sm truncate mb-1">{file.name}</h4>
                                  <p className="text-xs text-gray-500">
                                    {formatFileSize(file.size)}
                                    {imageCommentCount > 0 && (
                                      <span className="ml-2">• {imageCommentCount} comentario{imageCommentCount !== 1 ? 's' : ''}</span>
                                    )}
                                  </p>
                                </CardContent>
                              </Card>
                            )
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <ImageIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-600 mb-2">No hay imágenes</h3>
                        <p className="text-gray-500">Sube algunas imágenes para empezar a visualizar tu proyecto.</p>
                      </div>
                    )}
                  </TabsContent>

                  {/* Contenido Documentos */}
                  <TabsContent value="documents" className="p-6">
                    {filesLoading ? (
                      <div className="flex justify-center items-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin" />
                        <span className="ml-3 text-lg">Cargando documentos...</span>
                      </div>
                    ) : documentFiles.length > 0 ? (
                      <div className="space-y-4">
                        {documentFiles.map((file) => (
                          <Card key={file.id} className="group hover:shadow-lg transition-all duration-300 border-0 shadow-md">
                            <CardContent className="p-6">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4 flex-1 min-w-0">
                                  {/* Icono del archivo */}
                                  <div className="flex-shrink-0 w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                                    <FileText className="w-6 h-6 text-blue-600" />
                                  </div>

                                  {/* Información del archivo */}
                                  <div className="flex-1 min-w-0">
                                    <h4 className="font-semibold text-gray-900 truncate text-base">{file.name}</h4>
                                    <p className="text-sm text-gray-500 mt-1">
                                      Tamaño: {formatFileSize(file.size)}
                                      <span className="mx-2">•</span>
                                      {file.type.includes('pdf') ? 'Documento PDF' : 'Documento'}
                                    </p>
                                  </div>
                                </div>

                                {/* Acciones */}
                                <div className="flex items-center gap-3 flex-shrink-0">
                                  <Button variant="default" size="sm" asChild className="bg-blue-600 hover:bg-blue-700">
                                    <Link href={`/proyectos/${projectId}/pdf/${encodeURIComponent(file.url)}`} target="_blank">
                                      <Eye className="w-4 h-4 mr-2" />
                                      Abrir
                                    </Link>
                                  </Button>

                                  <Button variant="outline" size="sm" asChild className="border-gray-300 hover:border-gray-400">
                                    <a href={file.url} download>
                                      <Download className="w-4 h-4 mr-2" />
                                      Descargar
                                    </a>
                                  </Button>

                                  {canEditProject && (
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-gray-500 hover:text-gray-700">
                                          <MoreHorizontal className="w-4 h-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => handleDeleteFile(file.id, file.name)} className="text-red-600 focus:text-red-600">
                                          <Trash2 className="h-4 w-4 mr-2" />
                                          Eliminar archivo
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-600 mb-2">No hay documentos</h3>
                        <p className="text-gray-500">Sube algunos documentos para complementar tu proyecto.</p>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="comments">
            {commentsLoading ? (
              <div className="flex justify-center items-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" /> <span className="ml-2">Cargando comentarios...</span>
              </div>
            ) : (
              <CommentSystem
                projectId={projectId}
                comments={comments.filter(c => c.type === 'general')}
                onAddComment={handleCommentAdded}
                onDeleteComment={handleCommentDeleted}
              />
            )}
          </TabsContent>
        </Tabs>

        {/* Zona de subida de archivos - Siempre visible */}
        {canEditProject && (
          <div className="mt-8">
            <FileUpload
              onFilesUploaded={handleFilesUploaded}
              projectId={projectId}
              maxFiles={20}
              maxSize={50 * 1024 * 1024} // 50MB
            />
          </div>
        )}

        {/* Modal de visualización de imágenes */}
        {selectedImage && (
          <ImageCommentModal
            imageUrl={selectedImage.url}
            imageIndex={selectedImage.index}
            onClose={() => setSelectedImage(null)}
            projectId={projectId}
            onCommentAdded={handleCommentAdded}
            onCommentDeleted={handleCommentDeleted}
          />
        )}
      </div>
    </DashboardLayout>
  )
}
