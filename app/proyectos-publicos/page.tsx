"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BookOpen, Search, Filter, Calendar, User, Loader2 } from "lucide-react"
import { getPublicProjects, getUniqueYears, type PublicProject } from "@/lib/projects"
import PublicHeader from "@/components/public-header"
import { useAuth } from "@/hooks/use-auth"

export default function ProyectosPublicosPage() {
  const { user } = useAuth() // Obtener el estado del usuario
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedAño, setSelectedAño] = useState("all")
  const [proyectos, setProyectos] = useState<PublicProject[]>([])
  const [años, setAños] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)

  const ITEMS_PER_PAGE = 9

  // Cargar datos al montar el componente
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        setError(null)

        const [proyectosData, añosData] = await Promise.all([
          getPublicProjects(),
          getUniqueYears()
        ])

        setProyectos(proyectosData)
        // Asegurarse de que los años son strings para evitar errores de tipo
        setAños(añosData.map(String))
      } catch (err) {
        console.error("Error cargando datos:", err)
        setError("Error al cargar los proyectos. Por favor, intenta de nuevo.")
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const filteredProyectos = proyectos.filter((proyecto) => {
    const matchesSearch =
      proyecto.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proyecto.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proyecto.autor.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesAño = selectedAño === "all" || proyecto.año === selectedAño

    return matchesSearch && matchesAño
  })

  const totalPages = Math.ceil(filteredProyectos.length / ITEMS_PER_PAGE)
  const paginatedProyectos = filteredProyectos.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  )

  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, selectedAño])

  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />

      {/* Header */}
      <section className="bg-gradient-to-br from-blue-50 to-indigo-100 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Proyectos Públicos</h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Explora una amplia colección de proyectos creados por estudiantes y cualquier interesado de toda España
            </p>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-8 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                placeholder="Buscar proyectos, autores o tecnologías..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-4">
              <Select value={selectedAño} onValueChange={setSelectedAño}>
                <SelectTrigger className="w-32">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Año" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {años.map((año) => (
                    <SelectItem key={año} value={año}>
                      {año}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </section>

      {/* Projects Grid */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Estado de carga */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <span className="ml-2 text-gray-600">Cargando proyectos...</span>
            </div>
          )}

          {/* Estado de error */}
          {error && !loading && (
            <div className="text-center py-12">
              <p className="text-red-500 text-lg mb-4">{error}</p>
              <Button
                variant="outline"
                onClick={() => window.location.reload()}
              >
                Reintentar
              </Button>
            </div>
          )}

          {/* Contenido normal */}
          {!loading && !error && (
            <>
              <div className="mb-6 flex items-center justify-between">
                <p className="text-gray-600">
                  Mostrando {paginatedProyectos.length} de {filteredProyectos.length} proyectos encontrados
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {paginatedProyectos.map((proyecto) => (
                  <Card key={proyecto.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                    <div className="relative h-48">
                      <Image
                        src={proyecto.imagen || "/placeholder.svg?height=200&width=300&text=Proyecto"}
                        alt={proyecto.titulo}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <CardHeader>
                      <CardTitle className="text-lg line-clamp-2">{proyecto.titulo}</CardTitle>
                      <CardDescription className="line-clamp-3">{proyecto.descripcion}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <User className="w-4 h-4" />
                          <span className="font-medium">{proyecto.autor}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            <span>{proyecto.fechaPublicacion}</span>
                          </div>
                        </div>



                        <Button className="w-full bg-transparent" variant="outline" asChild>
                          <Link href={`/proyectos-publicos/${proyecto.id}`}>Ver Proyecto</Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {filteredProyectos.length === 0 && proyectos.length > 0 && (
                <div className="text-center py-12">
                  <p className="text-gray-500 text-lg">
                    No se encontraron proyectos que coincidan con los filtros seleccionados.
                  </p>
                  <Button
                    variant="outline"
                    className="mt-4 bg-transparent"
                    onClick={() => {
                      setSearchTerm("")
                      setSelectedAño("all")
                    }}
                  >
                    Limpiar filtros
                  </Button>
                </div>
              )}

              {proyectos.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-gray-500 text-lg">
                    No hay proyectos públicos disponibles en este momento.
                  </p>
                </div>
              )}

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10 flex-wrap">
                  <Button
                    variant="outline"
                    className="bg-transparent"
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                  >
                    Anterior
                  </Button>
                  {Array.from({ length: totalPages }).map((_, index) => {
                    const pageNumber = index + 1
                    const isActive = pageNumber === currentPage
                    return (
                      <Button
                        key={pageNumber}
                        variant={isActive ? "default" : "outline"}
                        className={isActive ? "" : "bg-transparent"}
                        onClick={() => setCurrentPage(pageNumber)}
                      >
                        {pageNumber}
                      </Button>
                    )
                  })}
                  <Button
                    variant="outline"
                    className="bg-transparent"
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                  >
                    Siguiente
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Login Notice: Solo para usuarios no logueados */}
      {!user && (
        <section className="py-12 bg-blue-50">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">¿Quieres comentar y colaborar?</h2>
            <p className="text-gray-600 mb-6">
              Inicia sesión para poder comentar en los proyectos, dar me gusta y conectar con otros estudiantes
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" asChild>
                <Link href="/login">Iniciar Sesión</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/login">Crear Cuenta</Link>
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold">ProyecTeca</span>
              </div>
              <p className="text-gray-400 mb-4 max-w-md">
                La plataforma perfecta para estudiantes universitarios donde pueden compartir, explorar y colaborar en
                proyectos académicos innovadores.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Enlaces útiles</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="/proyectos-publicos" className="text-gray-400 hover:text-white">
                    Explorar Proyectos
                  </Link>
                </li>
                <li>
                  <Link href="/sobre-nosotros" className="text-gray-400 hover:text-white">
                    Sobre Nosotros
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="text-gray-400 hover:text-white">
                    Iniciar Sesión
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-12 pt-8 text-center text-gray-400">
            <p>&copy; 2024 ProyecTeca. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
