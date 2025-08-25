"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState } from "react"
import { createClient } from "@/lib/supabase"
import type { User } from "@supabase/supabase-js"


interface UserProfile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  role: 'student' | 'teacher' | 'admin'
  department: string | null
  created_at: string
  updated_at: string
}

interface AuthContextType {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  signOut: async () => { },
  refreshProfile: async () => { },
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)


  useEffect(() => {
    const supabase = createClient()

    // Obtener sesión inicial
    const getInitialSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession()

        if (error) {
          console.error("Error getting session:", error)
        } else {
          setUser(session?.user ?? null)

          if (session?.user) {
            // Crear perfil básico desde los metadatos del usuario, preservando avatar existente
            const basicProfile = {
              id: session.user.id,
              email: session.user.email || "",
              full_name: session.user.user_metadata?.full_name || null,
              avatar_url: avatarUrl, // Preservar avatar en memoria
              role: (session.user.user_metadata?.role as 'student' | 'teacher' | 'admin') || 'student',
              department: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }
            setProfile(basicProfile)

              // Cargar perfil desde BD en segundo plano (para obtener avatar_url)
              ; (async () => {
                try {
                  const { data } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', session.user!.id)
                    .single()
                  if (data) {
                    // Actualizar avatar en estado separado
                    if (data.avatar_url) {
                      setAvatarUrl(data.avatar_url)
                    }

                    setProfile({
                      ...data,
                      role: (data.role as 'student' | 'teacher' | 'admin') || 'student',
                      created_at: data.created_at || new Date().toISOString(),
                      updated_at: data.updated_at || new Date().toISOString()
                    })
                  }
                } catch (e) {
                  console.warn('No se pudo cargar perfil desde BD:', e)
                }
              })()
          } else {
            setProfile(null)
            setAvatarUrl(null)
          }
        }
      } catch (error) {
        console.error("Error in getInitialSession:", error)
      } finally {
        setLoading(false)
      }
    }

    getInitialSession()

    // Escuchar cambios de autenticación
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setUser(session?.user ?? null)

      if (session?.user) {
        // Crear perfil básico desde los metadatos del usuario, preservando avatar existente  
        const basicProfile = {
          id: session.user.id,
          email: session.user.email || "",
          full_name: session.user.user_metadata?.full_name || null,
          avatar_url: avatarUrl, // Preservar avatar en memoria
          role: (session.user.user_metadata?.role as 'student' | 'teacher' | 'admin') || 'student',
          department: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
        setProfile(basicProfile)

          // Cargar perfil desde BD en segundo plano (para obtener avatar_url)
          ; (async () => {
            try {
              const { data } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', session.user!.id)
                .single()
              if (data) {
                // Actualizar avatar en estado separado
                if (data.avatar_url) {
                  setAvatarUrl(data.avatar_url)
                }

                setProfile({
                  ...data,
                  role: (data.role as 'student' | 'teacher' | 'admin') || 'student',
                  created_at: data.created_at || new Date().toISOString(),
                  updated_at: data.updated_at || new Date().toISOString()
                })
              }
            } catch (e) {
              console.warn('No se pudo cargar perfil desde BD:', e)
            }
          })()
      } else {
        setProfile(null)
        setAvatarUrl(null)
      }

      setLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const signOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
    setAvatarUrl(null)
  }

  const refreshProfile = async () => {
    try {
      if (!user) return
      const supabase = createClient()
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      if (!error && data) {
        // Actualizar avatar en estado separado
        if (data.avatar_url) {
          setAvatarUrl(data.avatar_url)
        }

        setProfile({
          ...data,
          role: (data.role as 'student' | 'teacher' | 'admin') || 'student',
          created_at: data.created_at || new Date().toISOString(),
          updated_at: data.updated_at || new Date().toISOString()
        })
      }
    } catch (e) {
      console.warn('refreshProfile failed:', e)
    }
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth debe usarse dentro de AuthProvider")
  }
  return context
}
