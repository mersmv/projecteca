import { createClient } from "./supabase"
import type { Database } from "./supabase"
import type { ProjectWithProfile } from "./projects"

export interface UploadedFile {
  id: string
  name: string
  url: string
  type: string
  size: number
}

// Función simplificada para subir un único archivo
export async function upload(
  file: File,
  projectId: string,
  onProgress?: (progress: number) => void
): Promise<UploadedFile> {
  const supabase = createClient()
  const filePath = `${projectId}/${file.name}`

  console.log(`🚀 Subiendo archivo: ${file.name} a ${filePath}`)

  const { data, error } = await supabase.storage
    .from("project-files")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: true, // Sobrescribir si ya existe
      contentType: file.type,
    })

  if (error) {
    console.error(`❌ Error subiendo ${file.name}:`, error)
    throw new Error(`Error al subir el archivo: ${error.message}`)
  }

  console.log(`✅ Archivo ${file.name} subido, obteniendo URL pública...`)

  const { data: publicUrlData } = supabase.storage
    .from("project-files")
    .getPublicUrl(data.path)

  if (!publicUrlData) {
    throw new Error("No se pudo obtener la URL pública del archivo.")
  }

  console.log(`📝 Guardando registro del archivo en la base de datos...`)
  const { data: fileRecord, error: dbError } = await supabase
    .from('project_files')
    .insert({
      project_id: projectId,
      file_name: file.name,
      file_type: file.type,
      file_size: file.size,
      file_url: publicUrlData.publicUrl
    })
    .select()
    .single()

  if (dbError) {
    console.error(`❌ Error guardando registro para ${file.name}:`, dbError)
    // Intentar borrar el archivo subido si falla la inserción en BD
    await supabase.storage.from("project-files").remove([filePath])
    throw new Error(`Error al guardar el archivo en la base de datos: ${dbError.message}`)
  }

  const result: UploadedFile = {
    id: fileRecord.id,
    name: fileRecord.file_name,
    url: fileRecord.file_url,
    type: fileRecord.file_type,
    size: fileRecord.file_size,
  }

  console.log(`🎉 Archivo ${file.name} procesado y guardado. ID: ${result.id}`)
  return result
}


// Nueva función para subir múltiples archivos con reporte de progreso
export async function uploadMultipleFiles(
  files: File[],
  projectId: string,
  onProgress?: (progress: number, file: File) => void,
): Promise<UploadedFile[]> {
  const uploadPromises = files.map(file =>
    upload(file, projectId, (progress) => {
      if (onProgress) {
        onProgress(progress, file)
      }
    })
  )

  const results = await Promise.all(uploadPromises)
  return results
}

// Función para obtener archivos de un proyecto
export async function getProjectFiles(projectId: string): Promise<UploadedFile[]> {
  console.log("📁 Obteniendo archivos del proyecto:", projectId)

  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from('project_files')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error("❌ Error obteniendo archivos:", error)
      throw error
    }

    const files: UploadedFile[] = (data || []).map(record => ({
      id: record.id,
      name: record.file_name,
      url: record.file_url,
      type: record.file_type,
      size: record.file_size,
    }))

    console.log("✅ Obtenidos", files.length, "archivos")
    return files

  } catch (error) {
    console.error("💥 Error en getProjectFiles:", error)
    return []
  }
}

// Función para eliminar un archivo
export async function deleteFile(fileId: string): Promise<boolean> {
  console.log("🗑️ Eliminando archivo:", fileId)

  const supabase = createClient()

  try {
    // Primero obtener la información del archivo
    const { data: fileRecord, error: fetchError } = await supabase
      .from('project_files')
      .select('file_url')
      .eq('id', fileId)
      .single()

    if (fetchError) {
      console.error("❌ Error obteniendo información del archivo:", fetchError)
      throw fetchError
    }

    // Extraer el path del archivo del URL
    const urlParts = fileRecord.file_url.split('/')
    const filePath = urlParts.slice(-3).join('/') // projects/projectId/fileName

    // Eliminar archivo del storage
    const { error: storageError } = await supabase.storage
      .from("project-files")
      .remove([filePath])

    if (storageError) {
      console.error("❌ Error eliminando archivo del storage:", storageError)
      // Continuar para eliminar el registro de la BD aunque falle el storage
    }

    // Eliminar registro de la base de datos
    const { error: dbError } = await supabase
      .from('project_files')
      .delete()
      .eq('id', fileId)

    if (dbError) {
      console.error("❌ Error eliminando registro del archivo:", dbError)
      throw dbError
    }

    console.log("✅ Archivo eliminado exitosamente")
    return true

  } catch (error) {
    console.error("💥 Error en deleteFile:", error)
    return false
  }
}

// ==========================================
// FUNCIONES PARA PORTADA DE PROYECTO
// ==========================================
export async function uploadCoverImage(
  file: File,
  projectId: string,
  onProgress?: (progress: number) => void
): Promise<ProjectWithProfile> {
  const supabase = createClient()

  if (!file.type.startsWith("image/")) {
    throw new Error("Solo se permiten archivos de imagen")
  }
  if (file.size > 15 * 1024 * 1024) { // 15MB (aumentado para portadas)
    throw new Error("El archivo es demasiado grande. Máximo 15MB")
  }

  const fileExtension = file.name.split(".").pop()
  const fileName = `cover_${projectId}_${Date.now()}.${fileExtension}`
  const filePath = `${projectId}/${fileName}`

  const { data, error: uploadError } = await supabase.storage
    .from("project-files")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: true,
    })

  if (uploadError) {
    throw new Error(`Error al subir la imagen: ${uploadError.message}`)
  }

  const { data: publicUrlData } = supabase.storage
    .from("project-files")
    .getPublicUrl(data.path)

  if (!publicUrlData) {
    throw new Error("No se pudo obtener la URL pública de la portada")
  }

  const newCoverUrl = publicUrlData.publicUrl
  if (onProgress) onProgress(80)
  const { data: updatedProject, error: dbError } = await supabase
    .from("projects")
    .update({ cover_image_url: newCoverUrl })
    .eq("id", projectId)
    .select(`
      *,
      profiles:user_id (
        id,
        full_name,
        email,
        avatar_url
      )
    `)
    .single()

  if (dbError) {
    await supabase.storage.from("project-files").remove([filePath])
    throw new Error(`Error al guardar la portada: ${dbError.message}`)
  }

  if (!updatedProject) {
    throw new Error("No se pudo obtener el proyecto actualizado tras la subida.")
  }

  if (onProgress) onProgress(100)

  return updatedProject as ProjectWithProfile
}

// ==========================================
// FUNCIONES PARA AVATARES DE USUARIO
// ==========================================

// Función para subir avatar de usuario
export async function uploadAvatar(
  file: File,
  userId: string,
  onProgress?: (progress: number) => void
): Promise<string> {
  const supabase = createClient()

  // Validar que sea una imagen
  if (!file.type.startsWith('image/')) {
    throw new Error('Solo se permiten archivos de imagen')
  }

  // Validar tamaño (máximo 5MB para avatares)
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('El archivo es demasiado grande. Máximo 5MB')
  }

  // Generar nombre único para el avatar
  const fileExtension = file.name.split('.').pop()
  const fileName = `avatar_${userId}_${Date.now()}.${fileExtension}`
  const filePath = `${userId}/${fileName}`

  console.log(`🚀 Subiendo avatar: ${file.name} para usuario ${userId}`)

  // Simular progreso si se proporciona callback
  if (onProgress) {
    onProgress(10)
  }

  const { data, error } = await supabase.storage
    .from("user-avatars")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type,
    })

  if (error) {
    console.error(`❌ Error subiendo avatar:`, error)
    throw new Error(`Error al subir el avatar: ${error.message}`)
  }

  if (onProgress) {
    onProgress(50)
  }

  console.log(`✅ Avatar subido, obteniendo URL pública...`)

  const { data: publicUrlData } = supabase.storage
    .from("user-avatars")
    .getPublicUrl(data.path)

  if (!publicUrlData) {
    throw new Error("No se pudo obtener la URL pública del avatar")
  }

  if (onProgress) {
    onProgress(100)
  }

  console.log(`🎉 Avatar subido exitosamente: ${publicUrlData.publicUrl}`)
  return publicUrlData.publicUrl
}

// Función para eliminar avatar anterior del usuario
export async function deleteUserAvatar(userId: string, avatarUrl: string): Promise<void> {
  const supabase = createClient()

  try {
    // Extraer el path del archivo de la URL
    const urlParts = avatarUrl.split('/')
    const fileName = urlParts[urlParts.length - 1]
    const filePath = `${userId}/${fileName}`

    console.log(`🗑️ Eliminando avatar anterior: ${filePath}`)

    const { error } = await supabase.storage
      .from("user-avatars")
      .remove([filePath])

    if (error) {
      console.warn(`⚠️ No se pudo eliminar avatar anterior:`, error)
      // No lanzar error, solo log
    } else {
      console.log(`✅ Avatar anterior eliminado`)
    }
  } catch (error) {
    console.warn(`⚠️ Error al eliminar avatar anterior:`, error)
    // No lanzar error, solo log
  }
}

// Función para obtener URL de avatar con fallback
export function getAvatarUrl(avatarUrl: string | null, fallback: string = "/placeholder.svg"): string {
  if (!avatarUrl) return fallback

  // Si ya es una URL completa, devolverla
  if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) {
    return avatarUrl
  }

  // Si es un path relativo, construir URL completa
  return avatarUrl
}
