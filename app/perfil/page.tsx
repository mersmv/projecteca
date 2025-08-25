"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/use-toast"
import DashboardLayout from "@/components/dashboard-layout"
import { Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase"
import { uploadAvatar } from "@/lib/storage"
import { getUserProfileStatsWithCollaborations } from "@/lib/projects"

export default function PerfilPage() {
  const { user, profile, loading, refreshProfile } = useAuth()
  const [activeTab, setActiveTab] = useState("general")
  const [isEditing, setIsEditing] = useState(false)
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    biography: "",
    skills: "",
    github: "",
    linkedin: "",
    twitter: "",
  })

  // Estadísticas básicas
  const [userStats, setUserStats] = useState({
    totalProjects: 0,
    completedProjects: 0,
    inProgressProjects: 0
  })
  const [statsLoading, setStatsLoading] = useState(false)

  useEffect(() => {
    const loadStats = async () => {
      if (!user) return
      try {
        setStatsLoading(true)
        const stats = await getUserProfileStatsWithCollaborations(user.id)
        setUserStats(stats)
      } catch (e) {
        console.warn('No se pudieron cargar estadísticas de perfil:', e)
      } finally {
        setStatsLoading(false)
      }
    }
    loadStats()
  }, [user])

  // Inicializar datos del formulario cuando se carga el perfil
  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || "",
        email: profile.email || "",
        biography: "Estudiante apasionado por la tecnología y el desarrollo de software.", // Valor por defecto
        skills: "JavaScript, React, HTML, CSS", // Valores por defecto
        github: "",
        linkedin: "",
        twitter: "",
      })
      setCurrentAvatarUrl(profile.avatar_url || null)
    }
  }, [profile])

  // Cargar avatar desde la base de datos cuando se carga la página
  useEffect(() => {
    const loadAvatarFromDatabase = async () => {
      if (user && !currentAvatarUrl) {
        try {
          const supabase = createClient()
          const { data: userProfile, error } = await supabase
            .from('profiles')
            .select('avatar_url')
            .eq('id', user.id)
            .single()

          if (!error && userProfile?.avatar_url) {
            console.log('📸 Avatar cargado desde BD:', userProfile.avatar_url)
            setCurrentAvatarUrl(userProfile.avatar_url)
          }
        } catch (error) {
          console.log('No se pudo cargar avatar desde BD:', error)
        }
      }
    }

    loadAvatarFromDatabase()
  }, [user, currentAvatarUrl])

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

  // Función para obtener la fecha de registro formateada
  const getRegistrationDate = () => {
    if (!profile?.created_at) return new Date().toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
    return new Date(profile.created_at).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const handleSaveProfile = () => {
    setIsEditing(false)
    toast({
      title: "Perfil actualizado",
      description: "Los cambios en tu perfil han sido guardados correctamente.",
    })
  }

  const handleFormChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  // Mostrar loader mientras se cargan los datos del usuario
  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin" />
          <span className="ml-2">Cargando perfil...</span>
        </div>
      </DashboardLayout>
    )
  }

  // Mostrar error si no hay usuario
  if (!user || !profile) {
    return (
      <DashboardLayout>
        <div className="text-center py-8">
          <h2 className="text-2xl font-bold text-gray-900">Error</h2>
          <p className="text-gray-600">No se pudo cargar la información del perfil</p>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Mi Perfil</h1>
        {!isEditing ? (
          <Button onClick={() => setIsEditing(true)}>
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
            Editar Perfil
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setIsEditing(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveProfile}>Guardar Cambios</Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="md:col-span-1">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <div className="relative w-32 h-32 mb-4">
                  <Image
                    src={currentAvatarUrl || "/placeholder.svg"}
                    alt={getDisplayName()}
                    fill
                    className="rounded-full object-cover border-4 border-white shadow"
                  />
                </div>

                {/* Input de archivo cuando está editando */}
                {isEditing && (
                  <div className="mb-4">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          try {
                            setUploading(true)

                            // Validar tipo y tamaño
                            if (!file.type.startsWith('image/')) {
                              toast({ title: 'Archivo no válido', description: 'Solo se permiten archivos de imagen', variant: 'destructive' })
                              return
                            }
                            if (file.size > 5 * 1024 * 1024) { // 5MB
                              toast({ title: 'Archivo demasiado grande', description: 'El archivo debe ser menor a 5MB', variant: 'destructive' })
                              return
                            }

                            // Usar la función de storage ya implementada
                            const newAvatarUrl = await uploadAvatar(file, user.id)

                            // Actualizar perfil en la base de datos
                            const supabase = createClient()
                            const { data: updateData, error: updateError } = await supabase
                              .from('profiles')
                              .update({ avatar_url: newAvatarUrl })
                              .eq('id', user.id)
                              .select()

                            if (updateError) {
                              throw new Error(`Error actualizando perfil: ${updateError.message}`)
                            }

                            // Actualizar estado local inmediatamente
                            setCurrentAvatarUrl(newAvatarUrl)

                            // Actualizar también el perfil local para que se refleje inmediatamente
                            if (profile) {
                              profile.avatar_url = newAvatarUrl
                            }

                            // Mostrar mensaje de éxito
                            toast({ title: 'Foto de perfil actualizada', description: 'Tu avatar se ha actualizado correctamente.' })

                            // Salir del modo de edición
                            setIsEditing(false)

                            // Refrescar perfil desde el contexto (para actualizar avatar en header)
                            try {
                              await refreshProfile()
                            } catch { }

                          } catch (error: any) {
                            toast({ title: 'Error', description: error.message || 'No se pudo actualizar tu avatar', variant: 'destructive' })
                          } finally {
                            setUploading(false)
                          }
                        }
                      }}
                      className="text-sm"
                      disabled={uploading}
                    />
                    {uploading && (
                      <p className="text-sm text-blue-600 mt-2">Subiendo imagen...</p>
                    )}
                  </div>
                )}

                {/* Botón simple para cambiar foto */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(true)}
                  className="mb-4"
                >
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
                  Cambiar foto
                </Button>

                <h2 className="text-2xl font-bold">{getDisplayName()}</h2>
                <p className="text-gray-600">{profile.email}</p>
                <Badge className="mt-2">{getDisplayRole()}</Badge>
                {profile.department && (
                  <Badge variant="outline" className="mt-1">{profile.department}</Badge>
                )}

                <div className="w-full mt-6 space-y-2 text-left">
                  <div className="flex items-center gap-2 text-sm">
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
                      className="text-gray-500"
                    >
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                      <line x1="16" y1="2" x2="16" y2="6"></line>
                      <line x1="8" y1="2" x2="8" y2="6"></line>
                      <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                    <span>Registro: {getRegistrationDate()}</span>
                  </div>
                </div>

                <div className="w-full mt-6 flex flex-col gap-2">
                  <div className="flex justify-between">
                    <div className="text-center">
                      <p className="text-2xl font-bold">{userStats.completedProjects}</p>
                      <p className="text-xs text-gray-500">Finalizados</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">{userStats.inProgressProjects}</p>
                      <p className="text-xs text-gray-500">En Curso</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">{userStats.totalProjects}</p>
                      <p className="text-xs text-gray-500">Total</p>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="w-full mt-6 space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="github">GitHub</Label>
                        <Input
                          id="github"
                          value={formData.github}
                          onChange={(e) => handleFormChange('github', e.target.value)}
                          placeholder="Nombre de usuario de GitHub"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="linkedin">LinkedIn</Label>
                        <Input
                          id="linkedin"
                          value={formData.linkedin}
                          onChange={(e) => handleFormChange('linkedin', e.target.value)}
                          placeholder="Nombre de usuario de LinkedIn"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="twitter">Twitter</Label>
                        <Input
                          id="twitter"
                          value={formData.twitter}
                          onChange={(e) => handleFormChange('twitter', e.target.value)}
                          placeholder="Nombre de usuario de Twitter"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="proyectos">Proyectos</TabsTrigger>
            </TabsList>

            <TabsContent value="general">
              <Card>
                <CardHeader>
                  <CardTitle>Información Personal</CardTitle>
                  <CardDescription>Datos personales y profesionales</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isEditing ? (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="nombre">Nombre Completo</Label>
                        <Input
                          id="nombre"
                          value={formData.full_name}
                          onChange={(e) => handleFormChange('full_name', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={formData.email}
                          onChange={(e) => handleFormChange('email', e.target.value)}
                          disabled
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="biografia">Biografía</Label>
                        <Textarea
                          id="biografia"
                          value={formData.biography}
                          onChange={(e) => handleFormChange('biography', e.target.value)}
                          placeholder="Cuéntanos sobre ti..."
                          className="min-h-[100px]"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="habilidades">Habilidades (separadas por comas)</Label>
                        <Input
                          id="habilidades"
                          value={formData.skills}
                          onChange={(e) => handleFormChange('skills', e.target.value)}
                          placeholder="HTML, CSS, JavaScript, React..."
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <h3 className="font-semibold mb-2">Biografía</h3>
                        <p className="text-gray-600">
                          {formData.biography || "Estudiante apasionado por la tecnología y el desarrollo de software."}
                        </p>
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2">Habilidades</h3>
                        <div className="flex flex-wrap gap-2">
                          {formData.skills ? (
                            formData.skills.split(',').map((skill, index) => (
                              <Badge key={index} variant="outline">
                                {skill.trim()}
                              </Badge>
                            ))
                          ) : (
                            ["JavaScript", "React", "HTML", "CSS"].map((skill, index) => (
                              <Badge key={index} variant="outline">
                                {skill}
                              </Badge>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="proyectos">
              <Card>
                <CardHeader>
                  <CardTitle>Mis Proyectos</CardTitle>
                  <CardDescription>Proyectos destacados y en desarrollo</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <p className="text-gray-500">No tienes proyectos aún.</p>
                    <Button asChild className="mt-4">
                      <Link href="/proyectos/nuevo">Crear tu primer proyecto</Link>
                    </Button>
                  </div>
                </CardContent>
                <CardFooter>
                  <div className="w-full flex justify-between items-center">
                    <div className="flex gap-4">
                      <div>
                        <span className="text-sm text-gray-500">Finalizados</span>
                        <p className="text-xl font-bold">{userStats.completedProjects}</p>
                      </div>
                      <div>
                        <span className="text-sm text-gray-500">En curso</span>
                        <p className="text-xl font-bold">{userStats.inProgressProjects}</p>
                      </div>
                    </div>
                    <Button asChild>
                      <Link href="/proyectos">Ver todos los proyectos</Link>
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </DashboardLayout>
  )
}
