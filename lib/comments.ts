import { createClient } from "./supabase"
import type { Database } from "./supabase"

// Definir el tipo para un comentario, incluyendo la información del perfil del autor
export type CommentWithProfile = Database["public"]["Tables"]["comments"]["Row"] & {
  profiles: Pick<Database["public"]["Tables"]["profiles"]["Row"], "full_name" | "avatar_url" | "role"> | null
}

// Tipo de datos para crear un nuevo comentario
type NewComment = Omit<Database["public"]["Tables"]["comments"]["Insert"], "user_id"> & {
  user_id: string
}

/**
 * Obtiene todos los comentarios de un proyecto, incluyendo la información del perfil del autor.
 * @param projectId - El ID del proyecto.
 * @returns Una promesa que se resuelve en un array de comentarios con perfiles.
 */
export async function getComments(
  projectId: string,
  options?: { imageIndex?: number; pageNumber?: number }
): Promise<CommentWithProfile[]> {
  const supabase = createClient()

  let query = supabase
    .from("comments")
    .select(`
      *,
      profiles (
        full_name,
        avatar_url,
        role
      )
    `)
    .eq("project_id", projectId)

  if (options?.imageIndex !== undefined) {
    query = query.eq('image_index', options.imageIndex).eq('type', 'image_annotation');
  } else if (options?.pageNumber !== undefined) {
    query = query.eq('page_number', options.pageNumber).eq('type', 'pdf_annotation');
  } else {
    // Si no se especifica un índice de imagen o página, devolvemos todos los comentarios
    // Esta es la llamada que se hace al cargar el proyecto
  }

  const { data, error } = await query.order("created_at", { ascending: true })

  if (error) {
    console.error("Error fetching comments:", error)
    throw error
  }

  return data || []
}

/**
 * Crea un nuevo comentario en la base de datos.
 * @param commentData - El objeto de comentario a crear.
 * @returns Una promesa que se resuelve en el comentario recién creado.
 */
export async function createComment(
  commentData: Omit<Database["public"]["Tables"]["comments"]["Insert"], "user_id">
): Promise<Database["public"]["Tables"]["comments"]["Row"]> {
  const supabase = createClient()

  // Obtener el usuario actual
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error("Usuario no autenticado. No se puede comentar.")
  }

  const newComment: NewComment = {
    ...commentData,
    user_id: user.id,
  }

  const { data, error } = await supabase
    .from("comments")
    .insert(newComment)
    .select()
    .single()

  if (error) {
    console.error("Error creating comment:", error)
    throw error
  }

  return data
}

/**
 * Elimina un comentario de la base de datos.
 * La política RLS se asegurará de que solo el autor del comentario pueda eliminarlo.
 * @param commentId - El ID del comentario a eliminar.
 * @returns Una promesa que se resuelve si la eliminación fue exitosa.
 */
export async function deleteComment(commentId: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId)

  if (error) {
    console.error("Error deleting comment:", error)
    throw error
  }
}

// Función específica para comentarios en imágenes
export async function addImageComment(
  projectId: string,
  content: string,
  imageIndex: number,
  positionX?: number,
  positionY?: number
) {
  return createComment({
    project_id: projectId,
    content,
    type: "image_annotation",
    image_index: imageIndex,
    position_x: positionX,
    position_y: positionY,
  })
}

// Función específica para comentarios en PDFs
export async function addPdfComment(
  projectId: string,
  content: string,
  pageNumber: number,
  positionX?: number,
  positionY?: number
) {
  return createComment({
    project_id: projectId,
    content,
    type: "pdf_annotation",
    page_number: pageNumber,
    position_x: positionX,
    position_y: positionY,
  })
}
