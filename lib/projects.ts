import { createClient } from "./supabase"
import type { Database } from "./supabase"
import type { PostgrestError } from "@supabase/supabase-js";

type Project = Database["public"]["Tables"]["projects"]["Row"]
type ProjectInsert = Database["public"]["Tables"]["projects"]["Insert"]
type ProjectUpdate = Database["public"]["Tables"]["projects"]["Update"]
type Profile = Database["public"]["Tables"]["profiles"]["Row"]

// Tipo extendido para proyectos con información del perfil
export type ProjectWithProfile = Database["public"]["Tables"]["projects"]["Row"] & {
  profiles: Database["public"]["Tables"]["profiles"]["Row"] | null
}

// Tipo para proyecto público con información adicional
export type PublicProject = {
  id: string
  titulo: string
  descripcion: string
  autor: string
  año: string
  imagen: string | null
  calificacion: number
  fechaPublicacion: string

  estado: string
}

// Tipo para colaborador
export type CollaboratorProfile = Pick<Database["public"]["Tables"]["profiles"]["Row"], "id" | "full_name" | "email" | "avatar_url">;

// Tipo para colaborador extendido
export type Collaborator = Database["public"]["Tables"]["project_collaborators"]["Row"] & {
  projects: Pick<Database["public"]["Tables"]["projects"]["Row"], "title" | "description"> | null
}

// Helper functions

// Función para asegurar que el perfil del usuario existe
async function ensureUserProfile(userId: string, userEmail: string, userName?: string) {
  console.log("🔍 ensureUserProfile: Verificando perfil para usuario:", userId)
  const supabase = createClient()

  try {
    // Verificar si el perfil ya existe
    const { data: existingProfile, error: checkError } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", userId)
      .single()

    if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error("❌ ensureUserProfile: Error verificando perfil:", checkError)
      throw checkError
    }

    if (existingProfile) {
      console.log("✅ ensureUserProfile: Perfil ya existe")
      return existingProfile
    }

    // Crear el perfil si no existe
    console.log("📝 ensureUserProfile: Creando nuevo perfil")
    const { data: newProfile, error: insertError } = await supabase
      .from("profiles")
      .insert({
        id: userId,
        email: userEmail,
        full_name: userName || userEmail.split('@')[0],
        role: 'student'
      })
      .select()
      .single()

    if (insertError) {
      console.error("❌ ensureUserProfile: Error creando perfil:", insertError)
      throw insertError
    }

    console.log("🎉 ensureUserProfile: Perfil creado exitosamente:", newProfile)
    return newProfile
  } catch (error) {
    console.error("💥 ensureUserProfile: Error general:", error)
    throw error
  }
}

export async function createProject(project: Omit<ProjectInsert, "user_id" | "subject_id">) {
  const supabase = createClient()

  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError) {
      throw new Error("Error de autenticación")
    }

    if (!user) {
      throw new Error("Usuario no autenticado")
    }

    // Asegurar que el perfil del usuario existe
    await ensureUserProfile(user.id, user.email!, user.user_metadata?.full_name)

    const projectData = {
      ...project,
      user_id: user.id,
    }

    const { data, error } = await supabase.from("projects").insert(projectData).select().single()

    if (error) {
      throw error
    }

    return data
  } catch (error) {
    console.error("Error creating project:", error)
    throw error
  }
}

/**
 * Obtiene TODOS los proyectos de un usuario, tanto los propios como aquellos en los que colabora,
 * usando una única llamada a una función de base de datos (RPC).
 * @param userId - El ID del usuario.
 * @returns Una promesa que se resuelve en un array de proyectos con perfiles.
 */
export async function getProjectsForUser(userId: string): Promise<ProjectWithProfile[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .rpc('get_projects_for_user', { p_user_id: userId })
    .select(`
      *,
      profiles:user_id (
        full_name,
        avatar_url,
        role
      )
    `)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching user projects via RPC:", error)
    throw error
  }

  return (data || []) as unknown as ProjectWithProfile[]
}

// Función para obtener proyectos públicos con formato para la interfaz
export async function getPublicProjects(): Promise<PublicProject[]> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("projects")
      .select(`
        *,
        profiles:user_id (
          full_name,
          avatar_url
        )
      `)
      .eq("is_public", true)
      .order("created_at", { ascending: false })
      .limit(50)

    if (error) {
      console.error("Error fetching public projects:", error)
      throw error
    }

    // Transformar datos al formato esperado por la interfaz y obtener ratings
    const formattedProjects: PublicProject[] = await Promise.all(
      (data || []).map(async (project) => {
        // Obtener rating promedio para cada proyecto
        const ratingStats = await getProjectRatingStats(project.id)

        return {
          id: project.id,
          titulo: project.title,
          descripcion: project.description,
          autor: project.profiles?.full_name || 'Usuario Anónimo',
          año: project.created_at ? new Date(project.created_at).getFullYear().toString() : new Date().getFullYear().toString(),
          imagen: project.cover_image_url || null,
          calificacion: ratingStats.average_rating,
          fechaPublicacion: project.created_at ? new Date(project.created_at).toLocaleDateString('es-ES', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
          }) : new Date().toLocaleDateString('es-ES', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
          }),
          estado: project.status === 'completed' ? 'Completado' : 'En Progreso'
        }
      })
    )

    return formattedProjects
  } catch (error) {
    console.error("Error in getPublicProjects:", error)
    return []
  }
}

// Función para obtener proyectos públicos con datos raw (para uso interno)
export async function getPublicProjectsRaw(): Promise<ProjectWithProfile[]> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("projects")
      .select(`
        *,
        profiles:user_id (
          full_name,
          avatar_url
        )
      `)
      .eq("is_public", true)
      .order("created_at", { ascending: false })
      .limit(50)

    if (error) {
      console.error("Error fetching public projects raw:", error)
      throw error
    }

    return (data || []) as ProjectWithProfile[]
  } catch (error) {
    console.error("Error in getPublicProjectsRaw:", error)
    return []
  }
}


// Función para obtener los años únicos de proyectos
export async function getUniqueYears(): Promise<number[]> {
  console.log("🔍 getUniqueYears: Iniciando...")
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("projects")
      .select("created_at")
      .or("is_public.eq.true,status.eq.completed")

    if (error) {
      console.error("❌ getUniqueYears: Error:", error)
      throw error
    }

    // Extraer años únicos y convertirlos a número
    const years = [...new Set(data.map(p => p.created_at ? new Date(p.created_at).getFullYear() : new Date().getFullYear()))]

    console.log("✅ getUniqueYears: Años encontrados:", years)

    // Ordenar numéricamente de más reciente a más antiguo
    return years.sort((a, b) => b - a)
  } catch (err) {
    console.error("💥 getUniqueYears: Error general:", err)
    return []
  }
}

// Función para obtener estadísticas del dashboard del usuario
export async function getUserStats(userId: string) {
  const supabase = createClient()

  try {
    const [
      { data: ownProjects, error: ownError },
      { data: collaborativeProjects, error: collabError },
      { data: recentComments, error: commentsError }
    ] = await Promise.all([
      supabase
        .from("projects")
        .select("id, status, created_at")
        .eq("user_id", userId),
      supabase
        .from("project_collaborators")
        .select("project_id")
        .eq("user_id", userId)
        .eq("status", "accepted"),
      supabase
        .from("comments")
        .select("id, created_at")
        .eq("user_id", userId)
        .gte("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
    ])

    if (ownError) throw ownError
    if (collabError) throw collabError
    if (commentsError) throw commentsError

    const totalProjects = (ownProjects?.length || 0) + (collaborativeProjects?.length || 0)

    const activeProjects = ownProjects?.filter(p => p.status === "in_progress").length || 0
    const recentCommentsCount = recentComments?.length || 0
    const projectsThisMonth = ownProjects?.filter(p => {
      const createdAt = p.created_at ? new Date(p.created_at) : new Date()
      const thisMonth = new Date()
      return createdAt.getMonth() === thisMonth.getMonth() &&
        createdAt.getFullYear() === thisMonth.getFullYear()
    }).length || 0

    const stats = {
      totalProjects,
      activeProjects,
      recentCommentsCount,
      projectsThisMonth
    }
    return stats
  } catch (error) {
    console.error("Error en getUserStats:", error)
    return {
      totalProjects: 0,
      activeProjects: 0,
      recentCommentsCount: 0,
      projectsThisMonth: 0
    }
  }
}

export async function getUserProfileStats(userId: string) {
  const supabase = createClient()

  try {
    console.log("📊 Obteniendo estadísticas de perfil para usuario:", userId)

    // Obtener todos los proyectos del usuario
    const { data: projects, error } = await supabase
      .from("projects")
      .select("status")
      .eq("user_id", userId)

    if (error) {
      console.error("❌ Error obteniendo estadísticas:", error)
      throw error
    }

    const totalProjects = projects?.length || 0
    const completedProjects = projects?.filter(p => p.status === 'completed').length || 0
    const inProgressProjects = projects?.filter(p => p.status === 'in_progress').length || 0

    console.log("✅ Estadísticas de perfil obtenidas:", {
      totalProjects,
      completedProjects,
      inProgressProjects
    })

    return {
      totalProjects,
      completedProjects,
      inProgressProjects
    }
  } catch (error) {
    console.error("💥 Error en getUserProfileStats:", error)
    throw error
  }
}

// Función para obtener proyectos recientes del usuario (propios + colaborativos) con estadísticas
export async function getUserRecentProjects(userId: string, limit: number = 3) {
  const supabase = createClient()

  try {
    // Obtener proyectos propios
    const { data: ownProjects, error: ownError } = await supabase
      .from("projects")
      .select(`
        *,
        profiles:user_id ( full_name, avatar_url ),
        project_files (id),
        comments (id)
      `)
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(limit)

    if (ownError) {
      throw ownError
    }

    // Obtener proyectos colaborativos
    const { data: collaborations, error: collabError } = await supabase
      .from("project_collaborators")
      .select("project_id")
      .eq("user_id", userId)
      .eq("status", "accepted")

    if (collabError) {
      throw collabError
    }

    let collaborativeProjects: any[] = []
    if (collaborations && collaborations.length > 0) {
      const projectIds = collaborations.map(c => c.project_id)
      const { data: collabProjects, error: collabProjectsError } = await supabase
        .from("projects")
        .select(`
          *,
          profiles:user_id ( full_name, avatar_url ),
          project_files (id),
          comments (id)
        `)
        .in("id", projectIds)
        .order("updated_at", { ascending: false })
        .limit(limit)

      if (collabProjectsError) {
        throw collabProjectsError
      }
      collaborativeProjects = collabProjects || []
    }

    // Marcar proyectos como propios o colaborativos y añadir estadísticas
    const ownProjectsWithMeta = (ownProjects || []).map(project => ({
      ...project,

      isOwner: true,
      filesCount: project.project_files?.length || 0,
      commentsCount: project.comments?.length || 0
    }))

    const collabProjectsWithMeta = collaborativeProjects.map(project => ({
      ...project,

      isOwner: false,
      filesCount: project.project_files?.length || 0,
      commentsCount: project.comments?.length || 0
    }))

    const allProjects = [...ownProjectsWithMeta, ...collabProjectsWithMeta]
    const sortedProjects = allProjects
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .slice(0, limit)

    return sortedProjects
  } catch (error) {
    console.error("Error en getUserRecentProjects:", error)
    return []
  }
}


// Función para obtener los detalles de un solo proyecto
export async function getProject(projectId: string) {
  console.log(`🔍 getProject: Obteniendo proyecto ${projectId}`)
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("projects")
      .select(
        `
        *,
        profiles:user_id (
          full_name,
          avatar_url,
          email
        ),
        project_files (*),
        comments (
          *,
          profiles:user_id (
            full_name,
            avatar_url
          )
        )
      `
      )
      .eq("id", projectId)
      .single()

    if (error) {
      console.error(`❌ Error obteniendo proyecto ${projectId}:`, error)
      throw error
    }

    console.log(`✅ Proyecto ${projectId} obtenido con éxito`)
    return data
  } catch (error) {
    console.error(`💥 Error en getProject ${projectId}:`, error)
    throw error
  }
}

// Función para actualizar un proyecto
export async function updateProject(projectId: string, updates: ProjectUpdate) {
  const supabase = createClient()

  // Si se está marcando como completado, automáticamente hacerlo público
  if (updates.status === 'completed') {
    updates.is_public = true
    console.log("📋 Proyecto marcado como completado - automáticamente haciéndolo público")
  }

  const { data, error } = await supabase.from("projects").update(updates).eq("id", projectId).select().single()

  if (error) {
    throw error
  }
  return data
}

// Función para obtener los colaboradores de un proyecto
export async function getCollaborators(projectId: string): Promise<CollaboratorProfile[]> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc('get_project_collaborators', { p_project_id: projectId })

  if (error) {
    console.error("Error fetching collaborators:", error)
    throw error
  }
  return data || []
}

// Función para añadir un colaborador a un proyecto
export async function addCollaborator(projectId: string, userEmail: string): Promise<void> {
  const supabase = createClient()

  console.log("🔍 [addCollaborator] Iniciando proceso:", { projectId, userEmail })

  // Verificar que el usuario actual esté autenticado
  const { data: { user: currentUser }, error: authError } = await supabase.auth.getUser()
  if (authError || !currentUser) {
    console.error("❌ [addCollaborator] Error de autenticación:", authError)
    throw new Error("Usuario no autenticado")
  }

  console.log("✅ [addCollaborator] Usuario autenticado:", currentUser.id)

  // Verificar que el proyecto existe y que el usuario actual es el propietario
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, user_id, title")
    .eq("id", projectId)
    .single()

  if (projectError || !project) {
    console.error("❌ [addCollaborator] Error al buscar proyecto:", projectError)
    throw new Error("Proyecto no encontrado")
  }

  const isOwner = project.user_id === currentUser.id

  console.log("🔍 [addCollaborator] Verificación de permisos:", {
    isOwner,
    projectUserId: project.user_id,
    currentUserId: currentUser.id,
    projectTitle: project.title
  })

  if (!isOwner) {
    console.error("❌ [addCollaborator] Usuario no es propietario:", {
      projectUserId: project.user_id,
      currentUserId: currentUser.id
    })
    throw new Error("Solo el propietario del proyecto puede invitar colaboradores")
  }

  console.log("✅ [addCollaborator] Proyecto verificado:", project.title)

  // Usar la función segura de SQL
  console.log("🔄 [addCollaborator] Invitando usuario con función segura...")

  const { data: result, error: inviteError } = await supabase
    .rpc('invite_user_to_project' as any, {
      user_email: userEmail.trim(),
      project_id: projectId
    })

  console.log("🔍 [addCollaborator] Resultado de invitación:", { result, inviteError })

  if (inviteError) {
    console.error("❌ [addCollaborator] Error en función de invitación:", inviteError)
    throw new Error(`Error al invitar usuario: ${inviteError.message}`)
  }

  // Verificar si result es un objeto con success
  const resultObj = result as { success?: boolean; error?: string } | null

  if (!resultObj || resultObj.success === false) {
    console.error("❌ [addCollaborator] Invitación falló:", resultObj)
    throw new Error(resultObj?.error || "Error desconocido al invitar usuario")
  }

  console.log("✅ [addCollaborator] Usuario invitado exitosamente:", resultObj)
}

// Función para eliminar un colaborador
export async function removeCollaborator(projectId: string, userId: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from("project_collaborators")
    .delete()
    .eq("project_id", projectId)
    .eq("user_id", userId)

  if (error) {
    throw error
  }
}

// Función para buscar usuarios por email
export async function searchUsersByEmail(query: string, limit: number = 5) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return []

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email')
    .ilike('email', `%${query}%`)
    .not('id', 'eq', user.id) // Excluir al usuario actual
    .limit(limit)

  if (error) {
    console.error('Error searching users:', error)
    return []
  }
  return data
}

/**
 * Sincroniza los proyectos marcados como 'completed' para que sean públicos.
 * Esta función está pensada para ser llamada desde un cron job o una función de borde.
 */
export async function syncCompletedProjectsAsPublic() {
  console.log("🔄 Sincronizando proyectos completados a públicos...")
  const supabase = createClient()

  const { data, error }: { data: { id: string }[] | null, error: PostgrestError | null } = await supabase
    .from("projects")
    .update({ is_public: true })
    .eq("status", "completed")
    .neq("is_public", true) // Solo actualizar los que no son ya públicos
    .select("id")

  if (error) {
    console.error("❌ Error al sincronizar proyectos:", error)
    throw error
  }

  if (data && data.length > 0) {
    console.log(`✅ ${data.length} proyectos han sido actualizados a públicos.`)
  } else {
    console.log("ℹ️ No hay nuevos proyectos completados para sincronizar.")
  }

  return data
}

// Función para marcar proyectos como públicos manualmente (para testing/debug)
export async function markSomeProjectsAsPublic() {
  console.log("🔄 Marcando algunos proyectos como públicos...")
  const supabase = createClient()

  try {
    // Obtener algunos proyectos para marcar como públicos
    const { data: projects, error: fetchError } = await supabase
      .from('projects')
      .select('id, title, status, is_public')
      .limit(10)

    if (fetchError) {
      console.error('Error obteniendo proyectos:', fetchError)
      return { success: false, error: fetchError }
    }

    if (!projects || projects.length === 0) {
      console.log('No se encontraron proyectos para marcar como públicos')
      return { success: true, count: 0 }
    }

    console.log(`📋 Proyectos encontrados: ${projects.length}`)
    projects.forEach(p => console.log(`  - ${p.title} (público: ${p.is_public}, estado: ${p.status})`))

    // Marcar los primeros proyectos como públicos (incluso si ya lo son)
    const { data, error } = await supabase
      .from('projects')
      .update({ is_public: true })
      .in('id', projects.map(p => p.id))
      .select('id, title, is_public')

    if (error) {
      console.error('Error marcando proyectos como públicos:', error)
      return { success: false, error }
    }

    console.log(`✅ ${data?.length || 0} proyectos marcados como públicos:`)
    data?.forEach(p => console.log(`  - ${p.title} (público: ${p.is_public})`))

    return { success: true, count: data?.length || 0, projects: data }
  } catch (error) {
    console.error('Error general marcando proyectos:', error)
    return { success: false, error }
  }
}

// Obtener proyectos del usuario para la página de perfil
export async function getUserProjects(userId: string, limit: number = 6) {
  console.log(`🔍 getUserProjects: Obteniendo proyectos del usuario ${userId}`)
  const supabase = createClient()

  try {
    console.log("📁 Obteniendo proyectos destacados para usuario:", userId)

    const { data: projects, error } = await supabase
      .from("projects")
      .select(`
        id,
        title,
        description,
        status,
        created_at,
        updated_at
      `)
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(limit)

    if (error) {
      console.error("❌ Error obteniendo proyectos destacados:", error)
      throw error
    }

    console.log("✅ Proyectos destacados obtenidos:", projects?.length || 0)

    return projects || []
  } catch (error) {
    console.error("💥 Error en getUserProjects:", error)
    throw error
  }
}


// INVITACIONES

// Obtener invitaciones pendientes
export async function getPendingInvitations(userId: string): Promise<Collaborator[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('project_collaborators')
    .select(`
            *,
            projects (
                title,
                description
            )
        `)
    .eq('user_id', userId)
    .eq('status', 'pending')

  if (error) {
    console.error('Error fetching pending invitations:', error)
    return []
  }
  return data as Collaborator[]
}

// SISTEMA DE RATINGS/PUNTUACIÓN

export interface ProjectRating {
  id: string
  project_id: string
  user_id: string
  rating: number
  comment: string | null
  created_at: string | null
  updated_at: string | null
}

export interface RatingStats {
  average_rating: number
  total_ratings: number
  rating_distribution: {
    '5_star': number
    '4_star': number
    '3_star': number
    '2_star': number
    '1_star': number
  }
}

export interface UserRating {
  rating: number
  comment: string | null
  created_at: string | null
  updated_at: string | null
}

// Obtener estadísticas de rating de un proyecto
export async function getProjectRatingStats(projectId: string): Promise<RatingStats> {
  const supabase = createClient()

  const { data, error } = await supabase
    .rpc('get_project_rating_stats', { p_project_id: projectId })

  if (error) {
    console.error("Error fetching rating stats:", error)
    return {
      average_rating: 0,
      total_ratings: 0,
      rating_distribution: {
        '5_star': 0,
        '4_star': 0,
        '3_star': 0,
        '2_star': 0,
        '1_star': 0
      }
    }
  }

  // Convertir el JSON de retorno al tipo RatingStats
  const stats = data as unknown as RatingStats
  return stats || {
    average_rating: 0,
    total_ratings: 0,
    rating_distribution: {
      '5_star': 0,
      '4_star': 0,
      '3_star': 0,
      '2_star': 0,
      '1_star': 0
    }
  }
}

// Obtener el rating de un usuario para un proyecto específico
export async function getUserProjectRating(projectId: string, userId: string): Promise<UserRating | null> {
  const supabase = createClient()

  const { data, error } = await supabase
    .rpc('get_user_project_rating', {
      p_project_id: projectId,
      p_user_id: userId
    })

  if (error) {
    console.error("Error fetching user rating:", error)
    return null
  }

  // Convertir el JSON de retorno al tipo UserRating
  return data ? (data as unknown as UserRating) : null
}

// Crear o actualizar un rating
export async function createOrUpdateRating(
  projectId: string,
  rating: number,
  comment?: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  const supabase = createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return {
      success: false,
      error: "Debes estar autenticado para puntuar proyectos"
    }
  }

  const { data, error } = await supabase
    .rpc('upsert_project_rating', {
      p_project_id: projectId,
      p_user_id: user.id,
      p_rating: rating,
      p_comment: comment || undefined
    })

  if (error) {
    console.error("Error creating/updating rating:", error)
    return {
      success: false,
      error: error.message
    }
  }

  // Convertir el JSON de retorno al tipo de respuesta esperado
  const result = data as { success: boolean; message?: string; error?: string }
  return result || { success: false, error: "Error desconocido" }
}

// Obtener todos los ratings de un proyecto (para mostrar comentarios)
export async function getProjectRatings(projectId: string): Promise<ProjectRating[]> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from('project_ratings')
    .select(`
      *,
      profiles:user_id (
        full_name,
        avatar_url
      )
    `)
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error("Error fetching project ratings:", error)
    return []
  }

  return (data || []) as ProjectRating[]
}

// Aceptar una invitación
export async function acceptInvitation(collaborationId: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('project_collaborators')
    .update({ status: 'accepted' })
    .eq('id', collaborationId)

  if (error) {
    throw error
  }
}

// Rechazar una invitación
export async function rejectInvitation(collaborationId: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('project_collaborators')
    .delete()
    .eq('id', collaborationId)

  if (error) {
    throw error
  }
}

export async function getUserProfileStatsWithCollaborations(userId: string) {
  const supabase = createClient()

  try {
    // Proyectos propios
    const { data: ownProjects, error: ownError } = await supabase
      .from("projects")
      .select("id, status")
      .eq("user_id", userId)

    if (ownError) {
      throw ownError
    }

    // Proyectos donde es colaborador aceptado
    const { data: collabRows, error: collabError } = await supabase
      .from("project_collaborators")
      .select("project_id")
      .eq("user_id", userId)
      .eq("status", "accepted")

    if (collabError) {
      throw collabError
    }

    let collabProjects: { id: string; status: string }[] = []
    if (collabRows && collabRows.length > 0) {
      const projectIds = collabRows.map(r => r.project_id)
      const { data: projectsById, error: projectsError } = await supabase
        .from("projects")
        .select("id, status")
        .in("id", projectIds)

      if (projectsError) {
        throw projectsError
      }
      collabProjects = (projectsById || []).map(p => ({ ...p, status: p.status || 'draft' }))
    }

    // Unir y deduplicar por id
    const all = [...(ownProjects || []), ...collabProjects]
    const uniqueById = new Map<string, { id: string; status: string }>()
    for (const p of all) {
      if (!uniqueById.has(p.id)) uniqueById.set(p.id, { ...p, status: p.status || 'draft' })
    }

    const allProjects = Array.from(uniqueById.values())

    const totalProjects = allProjects.length
    const completedProjects = allProjects.filter(p => p.status === "completed").length
    const inProgressProjects = allProjects.filter(p => p.status === "in_progress").length

    return {
      totalProjects,
      completedProjects,
      inProgressProjects,
    }
  } catch (error) {
    console.error("Error en getUserProfileStatsWithCollaborations:", error)
    return {
      totalProjects: 0,
      completedProjects: 0,
      inProgressProjects: 0,
    }
  }
}
