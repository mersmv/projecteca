"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Loader2, AlertCircle, CheckCircle } from "lucide-react"
import DashboardLayout from "@/components/dashboard-layout"
import FileUpload from "@/components/file-upload"
import ProjectCoverUpload from "@/components/project-cover-upload"
import { useAuth } from "@/hooks/use-auth"
import { createProject } from "@/lib/projects"
import Link from "next/link"

export default function NuevoProyectoPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const [formData, setFormData] = useState({
    titulo: "",
    descripcion: "",
    isPublic: false,
  })
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([])
  const [projectCoverUrl, setProjectCoverUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [navigating, setNavigating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null)

  // Ya no necesitamos precargar asignaturas, el combobox trae sugerencias y permite crear nuevas

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user) {
      setError("Debes estar autenticado para crear un proyecto")
      return
    }

    try {
      setLoading(true)
      setError(null)

      console.log("🚀 Creando proyecto con datos:", {
        title: formData.titulo,
        description: formData.descripcion,
        is_public: formData.isPublic,
        status: "in_progress"
      })

      // Crear el proyecto en Supabase
      const newProject = await createProject({
        title: formData.titulo,
        description: formData.descripcion,
        is_public: formData.isPublic,
        status: "in_progress"
      })

      console.log("✅ Proyecto creado exitosamente:", newProject)
      setCreatedProjectId(newProject.id)
      setSuccess(true)

      // Si no hay archivos, redirigir inmediatamente
      if (uploadedFiles.length === 0) {
        setTimeout(() => {
          router.push(`/proyectos/${newProject.id}`)
        }, 1500)
      } else {
        // Si hay archivos, mostrar mensaje para subirlos
        console.log("📁 Proyecto creado. Ahora puedes subir archivos.")
      }

    } catch (err: any) {
      console.error("❌ Error creando proyecto:", err)
      setError(err.message || "Error al crear el proyecto. Por favor, intenta de nuevo.")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
    // Limpiar error cuando el usuario empiece a escribir
    if (error) setError(null)
  }

  const handleFilesUploaded = (files: any[]) => {
    setUploadedFiles(files)
    console.log("📁 Archivos subidos:", files)

    // Si el proyecto ya fue creado y hay archivos, podemos redirigir
    if (createdProjectId && files.length > 0) {
      setTimeout(() => {
        router.push(`/proyectos/${createdProjectId}`)
      }, 2000)
    }
  }

  const handleGoToProject = () => {
    if (createdProjectId) {
      setNavigating(true)
      router.push(`/proyectos/${createdProjectId}`)
    }
  }

  const isFormValid = formData.titulo.trim() && formData.descripcion.trim()

  if (authLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <span className="ml-2 text-gray-600">Cargando...</span>
        </div>
      </DashboardLayout>
    )
  }

  if (!user) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
            <p className="text-lg text-gray-600">Debes iniciar sesión para crear un proyecto</p>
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
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Crear Nuevo Proyecto</h1>
          <p className="text-gray-600 mt-2">Completa la información y sube los archivos de tu proyecto académico.</p>
        </div>

        {/* Mensaje de éxito */}
        {success && (
          <Card className="mb-6 border-green-200 bg-green-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-6 h-6 text-green-600" />
                <div>
                  <p className="text-green-800 font-medium">¡Proyecto creado exitosamente!</p>
                  <p className="text-green-700 text-sm">
                    {uploadedFiles.length > 0
                      ? "Ahora puedes subir archivos o ir directamente al proyecto."
                      : "Puedes subir archivos ahora o hacerlo más tarde desde el proyecto."
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Mensaje de error */}
        {error && (
          <Card className="mb-6 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-6 h-6 text-red-600" />
                <div>
                  <p className="text-red-800 font-medium">Error al crear el proyecto</p>
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Información del Proyecto</CardTitle>
              <CardDescription>Proporciona los detalles básicos de tu proyecto académico.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="titulo">Título del Proyecto *</Label>
                <Input
                  id="titulo"
                  placeholder="Ej: Diseño de Aplicación Móvil para Gestión de Tareas"
                  value={formData.titulo}
                  onChange={(e) => handleInputChange("titulo", e.target.value)}
                  disabled={loading}
                  required
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="isPublic"
                  checked={formData.isPublic}
                  onCheckedChange={(checked) => handleInputChange("isPublic", checked)}
                  disabled={loading}
                />
                <Label htmlFor="isPublic">Hacer proyecto público</Label>
                <p className="text-xs text-gray-500 ml-2">
                  (Los proyectos completados se hacen públicos automáticamente)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="descripcion">Descripción del Proyecto *</Label>
                <Textarea
                  id="descripcion"
                  placeholder="Describe brevemente el objetivo, metodología y alcance de tu proyecto..."
                  className="min-h-[120px]"
                  value={formData.descripcion}
                  onChange={(e) => handleInputChange("descripcion", e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </CardContent>
          </Card>

          {/* Portada del proyecto */}
          <Card>
            <CardHeader>
              <CardTitle>Portada del Proyecto</CardTitle>
              <CardDescription>
                Sube una imagen de portada que represente tu proyecto.
                {!createdProjectId && (
                  <span className="text-blue-600 block mt-1">💡 Primero crea el proyecto para poder subir la portada.</span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {createdProjectId ? (
                <ProjectCoverUpload
                  currentCoverUrl={projectCoverUrl}
                  projectId={createdProjectId}
                  onUploadSuccess={(updatedProject) => {
                    setProjectCoverUrl(updatedProject?.cover_image_url || null)
                  }}
                />
              ) : (
                <div className="text-sm text-gray-600">Crea el proyecto para habilitar esta sección.</div>
              )}
            </CardContent>
          </Card>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              className="flex-1"
              disabled={loading}
            >
              Cancelar
            </Button>

            {/* Mostrar botón diferente según el estado */}
            {!createdProjectId ? (
              <Button
                type="submit"
                disabled={!isFormValid || loading}
                className="flex-1"
              >
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {loading ? "Creando..." : "Crear Proyecto"}
              </Button>
            ) : (
              <div className="flex-1 flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGoToProject}
                  disabled={navigating}
                  className="flex-1"
                >
                  {navigating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Ver Proyecto
                </Button>
                <Button
                  type="button"
                  onClick={handleGoToProject}
                  disabled={navigating}
                  className="flex-1"
                >
                  {navigating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {navigating ? "Navegando..." : "Finalizar"}
                </Button>
              </div>
            )}
          </div>

          {/* Zona de subida de archivos - Al final */}
          {createdProjectId && (
            <div className="mt-8">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">Archivos del Proyecto</h3>
                <p className="text-sm text-gray-600">
                  ✅ Proyecto creado. ¡Ahora puedes subir tus archivos!
                </p>
              </div>
              <FileUpload
                onFilesUploaded={handleFilesUploaded}
                acceptedTypes={{
                  "image/*": [".jpeg", ".png", ".jpg", ".gif", ".webp"],
                  "application/pdf": [".pdf"],
                  "application/msword": [".doc"],
                  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
                  "application/vnd.ms-powerpoint": [".ppt"],
                  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
                }}
                maxFiles={20}
                maxSize={50 * 1024 * 1024}
                projectId={createdProjectId}
              />
            </div>
          )}
        </form>
      </div>
    </DashboardLayout>
  )
}
