import { createClient, isSupabaseConfigured, getSupabaseDebugInfo } from "./supabase"

export async function signUp(email: string, password: string, fullName: string, role: "student" | "teacher") {
  if (!isSupabaseConfigured()) {
    const debugInfo = getSupabaseDebugInfo()
    console.error("Supabase not configured:", debugInfo)
    throw new Error("Supabase no está configurado correctamente. Verifica las variables de entorno.")
  }

  const supabase = createClient()
  if (!supabase) {
    throw new Error("No se pudo conectar con Supabase. Verifica la configuración.")
  }

  try {
    console.log("Attempting signup with:", { email, fullName, role })

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: role,
        },
      },
    })

    if (error) {
      console.error("Supabase signup error details:", {
        message: error.message,
        status: error.status,
        name: error.name,
        cause: error.cause,
      })

      // Manejar errores específicos con más detalle
      if (error.message.includes("Invalid API key") || error.message.includes("API key")) {
        const debugInfo = getSupabaseDebugInfo()
        console.error("API Key error debug info:", debugInfo)
        throw new Error(`Error de configuración del servidor. Debug: ${JSON.stringify(debugInfo)}`)
      }
      if (error.message.includes("User already registered")) {
        throw new Error("Este email ya está registrado. Intenta iniciar sesión.")
      }
      if (error.message.includes("Password")) {
        throw new Error("La contraseña debe tener al menos 6 caracteres.")
      }
      if (error.message.includes("Email")) {
        throw new Error("El formato del email no es válido.")
      }

      throw new Error(`Error de Supabase: ${error.message}`)
    }

    console.log("Signup successful:", { user: data.user?.id, session: !!data.session })
    return data
  } catch (error: any) {
    console.error("Auth signup error:", error)
    throw error
  }
}

export async function signIn(email: string, password: string) {
  const supabase = createClient()

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    console.error("Supabase signin error details:", {
      message: error.message,
      status: error.status,
      name: error.name,
      cause: error.cause,
    })

    // Manejar errores específicos
    if (error.message.includes("Invalid API key") || error.message.includes("API key")) {
      const debugInfo = getSupabaseDebugInfo()
      console.error("API Key error debug info:", debugInfo)
      throw new Error(`Error de configuración del servidor. Debug: ${JSON.stringify(debugInfo)}`)
    }
    if (error.message.includes("Invalid login credentials")) {
      throw new Error("Email o contraseña incorrectos.")
    }
    if (error.message.includes("Email not confirmed")) {
      throw new Error(
        "Debes confirmar tu email antes de iniciar sesión. Revisa tu bandeja de entrada y haz clic en el enlace de confirmación.",
      )
    }

    throw error
  }

  console.log("Signin successful:", { user: data.user?.id, session: !!data.session })
  return data
}

export async function signOut() {
  if (!isSupabaseConfigured()) {
    return
  }

  const supabase = createClient()
  if (!supabase) {
    return
  }

  try {
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error("Signout error:", error)
      throw error
    }
  } catch (error) {
    console.error("Auth signout error:", error)
    throw error
  }
}

export async function getCurrentUser() {
  if (!isSupabaseConfigured()) {
    return null
  }

  const supabase = createClient()
  if (!supabase) {
    return null
  }

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    return user
  } catch (error) {
    console.error("Get current user error:", error)
    return null
  }
}

export async function getUserProfile(userId: string) {
  console.log("🔍 getUserProfile: Iniciando para userId:", userId)
  
  if (!isSupabaseConfigured()) {
    console.error("❌ getUserProfile: Supabase no está configurado")
    throw new Error("Supabase no está configurado")
  }

  const supabase = createClient()
  if (!supabase) {
    console.error("❌ getUserProfile: No se pudo crear el cliente de Supabase")
    throw new Error("No se pudo crear el cliente de Supabase")
  }

  try {
    console.log("🔍 getUserProfile: Consultando perfil en BD para userId:", userId)
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle()

    if (error) {
      console.error("❌ getUserProfile: Error en consulta BD:", error)
      throw error
    }
    
    if (!data) {
      console.log("⚠️ getUserProfile: Perfil no encontrado, intentando crear uno nuevo")
      return await createUserProfile(userId)
    }
    
    console.log("✅ getUserProfile: Perfil encontrado:", data)
    return data
  } catch (error) {
    console.error("💥 getUserProfile: Error general:", error)
    throw error
  }
}

async function createUserProfile(userId: string) {
  console.log("🔨 createUserProfile: Creando perfil para userId:", userId)
  
  const supabase = createClient()
  if (!supabase) {
    throw new Error("No se pudo crear el cliente de Supabase")
  }

  try {
    // Obtener información del usuario autenticado
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      console.error("❌ createUserProfile: Error obteniendo usuario:", userError)
      throw new Error("No se pudo obtener información del usuario")
    }
    
    console.log("📝 createUserProfile: Información del usuario:", {
      id: user.id,
      email: user.email,
      user_metadata: user.user_metadata
    })
    
    // Crear perfil con la información disponible
    const { data: newProfile, error: insertError } = await supabase
      .from("profiles")
      .insert({
        id: userId,
        email: user.email || "",
        full_name: user.user_metadata?.full_name || null,
        role: user.user_metadata?.role || 'student'
      })
      .select()
      .single()
    
    if (insertError) {
      console.error("❌ createUserProfile: Error creando perfil:", insertError)
      throw insertError
    }
    
    console.log("✅ createUserProfile: Perfil creado exitosamente:", newProfile)
    return newProfile
  } catch (error) {
    console.error("💥 createUserProfile: Error general:", error)
    throw error
  }
}

export async function resendConfirmation(email: string) {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase no está configurado correctamente.")
  }

  const supabase = createClient()
  if (!supabase) {
    throw new Error("No se pudo conectar con Supabase.")
  }

  try {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email,
    })

    if (error) {
      console.error("Resend confirmation error:", error)
      throw new Error(`Error al reenviar confirmación: ${error.message}`)
    }

    return { success: true }
  } catch (error: any) {
    console.error("Auth resend confirmation error:", error)
    throw error
  }
}
