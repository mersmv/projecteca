"use client"

import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BookOpen, Target, Award, Mail } from "lucide-react"
import PublicHeader from "@/components/public-header"

export default function SobreNosotrosPage() {
  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 to-indigo-100 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Sobre
              <span className="text-blue-600 block">ProyecTeca</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Conoce nuestra misión, visión y el equipo que hace posible esta plataforma educativa innovadora
            </p>
          </div>
        </div>
      </section>

      {/* Misión y Visión */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <Card className="p-8">
              <CardHeader className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Target className="w-8 h-8 text-blue-600" />
                </div>
                <CardTitle className="text-2xl">Nuestra Misión</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-center">
                  Crear un repositorio universitario donde estudiantes puedan compartir, consultar y colaborar en
                  proyectos académicos de diferentes carreras, promoviendo el intercambio de conocimientos y la
                  innovación educativa en el ámbito universitario español.
                </p>
              </CardContent>
            </Card>

            <Card className="p-8">
              <CardHeader className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Award className="w-8 h-8 text-green-600" />
                </div>
                <CardTitle className="text-2xl">Nuestra Visión</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-center">
                  Convertirse en la principal plataforma de referencia académica donde estudiantes universitarios
                  españoles puedan acceder a una amplia biblioteca de proyectos universitarios, facilitando la
                  investigación, el aprendizaje colaborativo y el desarrollo académico.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Contacto */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Contacta con Nosotros</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              ¿Tienes preguntas o sugerencias? Nos encantaría escucharte
            </p>
          </div>
          <div className="max-w-md mx-auto">
            <Card className="text-center p-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold mb-4">Contacto Académico</h3>
              <p className="text-gray-600 mb-2">Para consultas sobre proyectos, colaboraciones universitarias o soporte técnico:</p>
              <p className="text-blue-600 font-medium">contacto@proyecteca.edu</p>
              <p className="text-sm text-gray-500 mt-4">Respuesta en 24-48 horas laborables</p>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold">ProyecTeca</span>
              </div>
              <p className="text-gray-400 mb-4 max-w-md">
                Repositorio universitario para compartir y consultar proyectos académicos de diferentes carreras
                y universidades españolas.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Enlaces Rápidos</h3>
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
            <div>
              <h3 className="text-lg font-semibold mb-4">Contacto</h3>
              <ul className="space-y-2 text-gray-400">
                <li>Email: contacto@proyecteca.edu</li>
                <li>Plataforma Universitaria</li>
                <li>España</li>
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
