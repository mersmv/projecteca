"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Loader2 } from "lucide-react"
import DashboardLayout from "@/components/dashboard-layout"
import PdfViewer from "./pdf-viewer"
import { getProject } from "@/lib/projects"
import type { ProjectWithProfile } from "@/lib/projects"

export default function PdfPage({ params }: { params: { id: string } }) {
  const [activeTab, setActiveTab] = useState("documento")
  const [project, setProject] = useState<ProjectWithProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadProject = async () => {
      try {
        setLoading(true)
        const projectData = await getProject(params.id)
        if (!projectData) {
          setError("Proyecto no encontrado")
          return
        }
        setProject(projectData as unknown as ProjectWithProfile)
      } catch (err) {
        console.error("Error loading project:", err)
        setError("Error al cargar el proyecto")
      } finally {
        setLoading(false)
      }
    }

    loadProject()
  }, [params.id])

  // Datos temporales hasta implementar project_files reales
  const mockData = {
    archivos: [
      { nombre: "Supabase-Architecture-Guide.pdf", tipo: "PDF", tamaño: "2.4 MB", fecha: "12/04/2023" },
      { nombre: "Database-Schema-Design.xlsx", tipo: "XLSX", tamaño: "1.8 MB", fecha: "10/04/2023" },
      { nombre: "Integration-Presentation.pptx", tipo: "PPTX", tamaño: "5.2 MB", fecha: "14/04/2023" },
    ],
  }

  // Comentarios de ejemplo para el PDF relacionados con Supabase
  const pdfComments = [
    {
      id: 1,
      pageNumber: 1,
      x: 20,
      y: 15,
      text: "La arquitectura de Supabase está muy bien explicada. Los diagramas ayudan a entender el flujo de datos.",
      author: {
        name: "Dr. Juan Pérez",
        avatar: "/placeholder.svg?height=40&width=40",
        role: "Profesor",
      },
      date: "20/04/2023",
    },
    {
      id: 2,
      pageNumber: 2,
      x: 50,
      y: 45,
      text: "Considera ampliar esta sección con más detalles sobre las políticas RLS (Row Level Security).",
      author: {
        name: "Dr. Juan Pérez",
        avatar: "/placeholder.svg?height=40&width=40",
        role: "Profesor",
      },
      date: "21/04/2023",
    },
    {
      id: 3,
      pageNumber: 3,
      x: 70,
      y: 30,
      text: "Los ejemplos de código para las funciones Edge son muy claros. Excelente documentación.",
      author: {
        name: "Laura Martínez",
        avatar: "/placeholder.svg?height=40&width=40",
        role: "Estudiante",
      },
      date: "22/04/2023",
    },
  ]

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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">{project.title}</h1>
        </div>
        <div
          className={`px-3 py-1 text-sm rounded-full ${project.status === "completed"
            ? "bg-green-100 text-green-800"
            : project.status === "in_progress"
              ? "bg-yellow-100 text-yellow-800"
              : "bg-gray-100 text-gray-800"
            }`}
        >
          {project.status === "completed" ? "Completado" : project.status === "in_progress" ? "En Progreso" : "Borrador"}
        </div>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Detalles del Proyecto</CardTitle>
              <CardDescription>
                Creado el {project.created_at ? new Date(project.created_at).toLocaleDateString() : 'No disponible'} • Actualizado el {project.updated_at ? new Date(project.updated_at).toLocaleDateString() : 'No disponible'}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p>{project.description}</p>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button variant="outline">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mr-2"
            >
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
            Editar
          </Button>
          <Button>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mr-2"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
            Subir Archivo
          </Button>
        </CardFooter>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="documento">Documento PDF</TabsTrigger>
          <TabsTrigger value="archivos">Otros Archivos</TabsTrigger>
          <TabsTrigger value="historial">Historial de Cambios</TabsTrigger>
        </TabsList>

        <TabsContent value="documento">
          <div className="bg-white rounded-lg border">
            <PdfViewer
              url="/placeholder.svg?height=800&width=600&text=PDF+Document"
              projectId={params.id}
              canComment={true}
            />
          </div>
        </TabsContent>

        <TabsContent value="archivos">
          <Card>
            <CardHeader>
              <CardTitle>Archivos del Proyecto</CardTitle>
              <CardDescription>Total: {mockData.archivos.length} archivos</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {mockData.archivos.map((archivo, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded bg-gray-100 flex items-center justify-center text-gray-500">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                          <polyline points="14 2 14 8 20 8"></polyline>
                          <line x1="16" y1="13" x2="8" y2="13"></line>
                          <line x1="16" y1="17" x2="8" y2="17"></line>
                          <polyline points="10 9 9 9 8 9"></polyline>
                        </svg>
                      </div>
                      <div>
                        <p className="font-medium">{archivo.nombre}</p>
                        <p className="text-xs text-gray-500">
                          {archivo.tipo} • {archivo.tamaño} • Subido el {archivo.fecha}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="mr-1"
                        >
                          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
                          <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                        Ver
                      </Button>
                      <Button variant="outline" size="sm">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="mr-1"
                        >
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                          <polyline points="17 8 12 3 7 8"></polyline>
                          <line x1="12" y1="3" x2="12" y2="15"></line>
                        </svg>
                        Descargar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="historial">
          <Card>
            <CardHeader>
              <CardTitle>Historial de Cambios</CardTitle>
              <CardDescription>Registro de modificaciones y actualizaciones del proyecto</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border-l-4 border-green-500 pl-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium">Proyecto creado</span>
                    <span className="text-sm text-gray-500">{project.created_at ? new Date(project.created_at).toLocaleDateString() : 'No disponible'}</span>
                  </div>
                  <p className="text-sm text-gray-600">Proyecto inicial de integración con Supabase creado</p>
                </div>

                {project.updated_at !== project.created_at && (
                  <div className="border-l-4 border-blue-500 pl-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">Última actualización</span>
                      <span className="text-sm text-gray-500">{project.updated_at ? new Date(project.updated_at).toLocaleDateString() : 'No disponible'}</span>
                    </div>
                    <p className="text-sm text-gray-600">Proyecto actualizado con nueva información</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  )
}
