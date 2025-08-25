"use client"

import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { BookOpen, Users, Eye, MessageSquare, Upload, Star, Calendar, ArrowRight, CheckCircle, Shield, Zap } from "lucide-react"
import { AuthRequiredButton } from "@/components/auth-guard"
import PublicHeader from "@/components/public-header"
import { useEffect, useState } from "react"
import { getPublicProjects, type PublicProject } from "@/lib/projects"

export default function HomePage() {
  // Datos dinámicos de proyectos destacados
  const [proyectosDestacados, setProyectosDestacados] = useState<PublicProject[]>([])
  const [isLoadingDestacados, setIsLoadingDestacados] = useState<boolean>(true)
  const [errorDestacados, setErrorDestacados] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    const fetchDestacados = async () => {
      try {
        const projects = await getPublicProjects()
        if (!isMounted) return
        setProyectosDestacados(projects.slice(0, 6))
      } catch (error) {
        if (!isMounted) return
        setErrorDestacados("No se pudieron cargar los proyectos destacados")
      } finally {
        if (!isMounted) return
        setIsLoadingDestacados(false)
      }
    }

    fetchDestacados()
    return () => {
      isMounted = false
    }
  }, [])

  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />

      {/* Primera sección de descripción del proyecto */}
      <section className="bg-gradient-to-br from-blue-50 to-indigo-100 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Comparte y descubre
              <span className="text-blue-600 block">proyectos universitarios</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              La plataforma definitiva para estudiantes universitarios. Sube tus proyectos, recibe feedback de profesores y compañeros,
              y explora una biblioteca de trabajos académicos de excelencia.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <AuthRequiredButton
                href="/proyectos/nuevo"
                size="lg"
                className="bg-blue-600 hover:bg-blue-700"
                actionName="crear un proyecto"
                actionDescription="Para subir y gestionar tus proyectos académicos necesitas una cuenta"
              >
                <Upload className="w-5 h-5 mr-2" />
                Subir mi Proyecto
              </AuthRequiredButton>
              <Button variant="outline" size="lg" asChild>
                <Link href="/proyectos-publicos">
                  <Eye className="w-5 h-5 mr-2" />
                  Explorar Proyectos
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Características principales */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">¿Por qué elegir ProyecTeca?</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Una plataforma diseñada específicamente para las necesidades académicas universitarias
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                  <MessageSquare className="w-6 h-6 text-blue-600" />
                </div>
                <CardTitle>Feedback Colaborativo</CardTitle>
                <CardDescription>
                  Recibe comentarios detallados de profesores y compañeros directamente sobre tu trabajo
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-green-600" />
                </div>
                <CardTitle>Seguro y Privado</CardTitle>
                <CardDescription>
                  Control total sobre la privacidad de tus proyectos con opciones de visibilidad granular
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                  <Zap className="w-6 h-6 text-purple-600" />
                </div>
                <CardTitle>Fácil de Usar</CardTitle>
                <CardDescription>
                  Interfaz intuitiva diseñada para estudiantes, sin complicaciones técnicas
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mb-4">
                  <Users className="w-6 h-6 text-yellow-600" />
                </div>
                <CardTitle>Colaboración en Equipo</CardTitle>
                <CardDescription>
                  Invita compañeros a colaborar y trabajen juntos en proyectos académicos
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center mb-4">
                  <Eye className="w-6 h-6 text-red-600" />
                </div>
                <CardTitle>Visualización Avanzada</CardTitle>
                <CardDescription>
                  Visor integrado de PDFs con anotaciones y comentarios interactivos
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-none shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mb-4">
                  <Star className="w-6 h-6 text-indigo-600" />
                </div>
                <CardTitle>Proyectos Destacados</CardTitle>
                <CardDescription>
                  Descubre proyectos excepcionales y encuentra inspiración para tu próximo trabajo
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Proyectos destacados */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Proyectos Destacados</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Descubre algunos de los mejores trabajos académicos compartidos por estudiantes
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
            {isLoadingDestacados && (
              Array.from({ length: 3 }).map((_, idx) => (
                <Card key={`skeleton-${idx}`} className="overflow-hidden animate-pulse">
                  <div className="relative h-48 bg-gray-200" />
                  <CardHeader>
                    <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
                    <div className="h-4 bg-gray-200 rounded w-full" />
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-gray-200 rounded" />
                        <div className="h-4 bg-gray-200 rounded w-1/2" />
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-gray-200 rounded" />
                        <div className="h-4 bg-gray-200 rounded w-1/3" />
                      </div>
                      <div className="h-4 bg-gray-200 rounded w-1/3" />
                    </div>
                  </CardContent>
                </Card>
              ))
            )}

            {!isLoadingDestacados && errorDestacados && (
              <div className="col-span-1 md:col-span-2 lg:col-span-3">
                <Card className="border-red-200">
                  <CardHeader>
                    <CardTitle className="text-red-600">Error</CardTitle>
                    <CardDescription>{errorDestacados}</CardDescription>
                  </CardHeader>
                </Card>
              </div>
            )}

            {!isLoadingDestacados && !errorDestacados && proyectosDestacados.length === 0 && (
              <div className="col-span-1 md:col-span-2 lg:col-span-3">
                <Card>
                  <CardHeader>
                    <CardTitle>No hay proyectos públicos aún</CardTitle>
                    <CardDescription>
                      Sé el primero en compartir un proyecto con la comunidad.
                    </CardDescription>
                  </CardHeader>
                </Card>
              </div>
            )}

            {!isLoadingDestacados && !errorDestacados && proyectosDestacados.map((proyecto) => (
              <Card key={proyecto.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="relative h-48">
                  <Image
                    src={proyecto.imagen || "/placeholder.svg?height=200&width=300&text=Proyecto"}
                    alt={proyecto.titulo}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute top-4 right-4">
                    <Badge className="bg-white text-gray-900 flex items-center gap-1">
                      <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                      {proyecto.calificacion}
                    </Badge>
                  </div>
                </div>
                <CardHeader>
                  <CardTitle className="text-lg line-clamp-2">{proyecto.titulo}</CardTitle>
                  <CardDescription className="line-clamp-3">{proyecto.descripcion}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Users className="w-4 h-4" />
                      <span className="font-medium">{proyecto.autor}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        <span>{proyecto.fechaPublicacion}</span>
                      </div>
                    </div>
                    <p className="text-sm text-blue-600 font-medium">Proyecto Académico</p>

                    <Button className="w-full" variant="outline" asChild>
                      <Link href={`/proyectos-publicos/${proyecto.id}`}>Ver Proyecto</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="text-center">
            <Button asChild size="lg" variant="outline">
              <Link href="/proyectos-publicos">
                Ver Todos los Proyectos
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-16 bg-blue-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            ¿Listo para compartir tu trabajo académico?
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Únete a la comunidad académica más activa. Comparte tus proyectos, recibe feedback y conecta con otros estudiantes.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="bg-white text-blue-600 hover:bg-gray-100" asChild>
              <Link href="/login">
                <CheckCircle className="w-5 h-5 mr-2" />
                Crear Cuenta Gratis
              </Link>
            </Button>
            <AuthRequiredButton
              variant="outline"
              size="lg"
              className="border-white text-white text-blue-600"
              actionName="subir tu primer proyecto"
              actionDescription="Para comenzar a subir y gestionar proyectos necesitas crear una cuenta"
            >
              <Upload className="w-5 h-5 mr-2" />
              Subir mi Primer Proyecto
            </AuthRequiredButton>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold">ProyecTeca</span>
              </div>
              <p className="text-gray-400">
                La plataforma de proyectos académicos para estudiantes universitarios.
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Producto</h3>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/proyectos-publicos" className="hover:text-white">Explorar Proyectos</Link></li>
                <li><Link href="/login" className="hover:text-white">Crear Cuenta</Link></li>
                <li><Link href="/sobre-nosotros" className="hover:text-white">Sobre Nosotros</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Soporte</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Centro de Ayuda</a></li>
                <li><a href="#" className="hover:text-white">Contacto</a></li>
                <li><a href="#" className="hover:text-white">FAQ</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Legal</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Privacidad</a></li>
                <li><a href="#" className="hover:text-white">Términos</a></li>
                <li><a href="#" className="hover:text-white">Cookies</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 ProyecTeca. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
