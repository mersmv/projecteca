"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { BookOpen, LogIn, UserPlus, LayoutDashboard } from "lucide-react"
import { useAuth } from "@/hooks/use-auth"

export default function PublicHeader() {
  const { user } = useAuth()

  return (
    <header className="bg-white border-b sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold">ProyecTeca</span>
            </Link>
          </div>

          <div className="hidden md:flex items-center space-x-8">
            <Link href="/proyectos-publicos" className="text-gray-700 hover:text-blue-600 font-medium">
              Proyectos
            </Link>
            <Link href="/sobre-nosotros" className="text-gray-700 hover:text-blue-600 font-medium">
              Sobre Nosotros
            </Link>
          </div>

          <nav className="flex items-center gap-4">
            {user ? (
              <Button asChild>
                <Link href="/dashboard">
                  <LayoutDashboard className="w-4 h-4 mr-2" />
                  Ir a la Plataforma
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="outline">
                  <Link href="/login">
                    <LogIn className="w-4 h-4 mr-2" />
                    Iniciar Sesión
                  </Link>
                </Button>
                <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white">
                  <Link href="/register">
                    <UserPlus className="w-4 h-4 mr-2" />
                    Registrarse
                  </Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  )
} 