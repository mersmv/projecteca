"use client"

import type React from "react"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@/components/ui/button"
import PersistentAvatar from "./persistent-avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import {
  BookOpen,
  Home,
  FolderOpen,
  Users,
  Settings,
  LogOut,
  Menu,
  Plus,
  Eye,
  MessageSquare,
  FileText,
  User,
  Shield,
} from "lucide-react"
import InvitationBell from "./invitation-bell"
import NavigationLoader from "./navigation-loader"

interface DashboardLayoutProps {
  children: React.ReactNode
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, profile, loading, signOut } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Sección sidebar con acceso a los proyectos, a tu perfil y al dashboard
  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Mis Proyectos", href: "/proyectos", icon: FolderOpen },
    { name: "Proyectos Públicos", href: "/proyectos-publicos", icon: Eye },
    { name: "Perfil", href: "/perfil", icon: User },
  ]

  const adminNavigation = [
    { name: "Panel Admin", href: "/admin", icon: Shield },
    { name: "Gestión", href: "/admin/gestion", icon: Settings },
    { name: "Profesores", href: "/admin/profesores", icon: Users },
    { name: "Roles", href: "/admin/roles", icon: FileText },
  ]

  const isActive = (href: string) => pathname === href

  // Función para obtener el nombre de display del usuario
  const getDisplayName = () => {
    if (profile?.full_name) {
      return profile.full_name
    }
    if (profile?.email) {
      return profile.email.split('@')[0]
    }
    return "Usuario"
  }

  // Función para obtener el rol de display
  const getDisplayRole = () => {
    if (!profile?.role) return "Usuario"

    switch (profile.role) {
      case 'student':
        return 'Estudiante'
      case 'teacher':
        return 'Profesor'
      case 'admin':
        return 'Administrador'
      default:
        return 'Usuario'
    }
  }

  // Función para obtener las iniciales del usuario
  const getUserInitials = () => {
    const name = getDisplayName()
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  // Determinar si el usuario es admin
  const isAdmin = profile?.role === 'admin'

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-16 items-center border-b px-6">
        <Link href="/" className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold">ProyecTeca</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-4 py-4">
        {navigation.map((item) => (
          <Link
            key={item.name}
            href={item.href}
            className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md ${isActive(item.href) ? "bg-blue-100 text-blue-900" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`}
            onClick={() => setSidebarOpen(false)}
          >
            <item.icon
              className={`mr-3 h-5 w-5 ${isActive(item.href) ? "text-blue-500" : "text-gray-400 group-hover:text-gray-500"
                }`}
            />
            {item.name}
          </Link>
        ))}

        {isAdmin && (
          <>
            <div className="pt-4">
              <p className="px-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">Administración</p>
            </div>
            {adminNavigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md ${isActive(item.href) ? "bg-red-100 text-red-900" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  }`}
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon
                  className={`mr-3 h-5 w-5 ${isActive(item.href) ? "text-red-500" : "text-gray-400 group-hover:text-gray-500"
                    }`}
                />
                {item.name}
              </Link>
            ))}
          </>
        )}
      </nav>

      {/* User section - Botón para hacer logout */}
      <div className="border-t p-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="w-full justify-start p-2">
              <PersistentAvatar
                src={profile?.avatar_url}
                alt={getDisplayName()}
                fallback={getUserInitials()}
                className="h-8 w-8 mr-3"
              />
              <div className="flex-1 text-left">
                <p className="text-sm font-medium">{getDisplayName()}</p>
                <p className="text-xs text-gray-500">{getDisplayRole()}</p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/perfil">
                <User className="mr-2 h-4 w-4" />
                Perfil
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={async () => {
                try {
                  await signOut()
                  router.push('/login')
                } catch (error) {
                  console.error('Error al cerrar sesión:', error)
                }
              }}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Cerrar Sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )

  return (
    <div className="h-screen flex bg-gray-50">
      <NavigationLoader />
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0">
        <div className="flex flex-col flex-grow bg-white border-r border-gray-200 overflow-y-auto">
          <SidebarContent />
        </div>
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="p-0 w-64">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="lg:pl-64 flex flex-col flex-1">
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="sm" className="lg:hidden">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
              </Sheet>
            </div>

            <div className="flex items-center space-x-4">
              {/* Te lleva a la página de creación de proyecto */}
              <Button variant="outline" size="sm" asChild>
                <Link href="/proyectos/nuevo">
                  <Plus className="h-4 w-4 mr-2" />
                  Nuevo Proyecto
                </Link>
              </Button>

              <InvitationBell />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <PersistentAvatar 
                      src={profile?.avatar_url} 
                      alt={getDisplayName()}
                      fallback={getUserInitials()}
                      className="h-8 w-8"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium">{getDisplayName()}</p>
                      <p className="text-xs text-gray-500">{getDisplayRole()}</p>
                      <p className="text-xs text-gray-400">{profile?.email || user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/perfil" className="flex items-center">
                      <User className="h-4 w-4 mr-2" />
                      Mi Perfil
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={async () => {
                      try {
                        await signOut()
                        router.push('/login')
                      } catch (error) {
                        console.error('Error al cerrar sesión:', error)
                      }
                    }}
                    className="flex items-center text-red-600"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Cerrar Sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1">
          <div className="py-6 px-4 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>
    </div>
  )
}
